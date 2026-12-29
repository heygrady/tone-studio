import { createMeter, type Meter } from '@heygrady/tone-mixer'
import type { MixSpotlight, Rig } from '@heygrady/tone-session'
import type { JSX } from '@solidjs/web'
import { createEffect, createSignal, For, onCleanup, Show } from 'solid-js'
import * as Tone from 'tone'
import { formatDb, formatSend } from '../shared/format.js'
import './dawRack.css'

export interface ConsoleStripProps {
  readonly rig: Rig
  readonly playing: boolean
  readonly activeParts: ReadonlySet<string>
  readonly volume: number
  readonly spotlight?: MixSpotlight | undefined
  readonly mutedParts?: ReadonlySet<string> | undefined
  readonly soloPart?: string | null | undefined
  readonly onToggleMute?: ((part: string) => void) | undefined
  readonly onToggleSolo?: ((part: string) => void) | undefined
  readonly onResetMuteSolo?: (() => void) | undefined
}

const PART_ORDER = [
  'drums',
  'bass',
  'chords',
  'arp',
  'lead',
  'effects',
] as const
const MASTER_MIN_DB = -48
const MASTER_MAX_DB = 3
const PEAK_HOLD_MS = 1200

function dbToPct(db: number, min = -36, max = 6): number {
  if (!Number.isFinite(db)) return 0
  return Math.min(100, Math.max(0, ((db - min) / (max - min)) * 100))
}

function sendToPct(db: number | undefined): number {
  if (db === undefined || !Number.isFinite(db)) return 0
  return dbToPct(db, -36, 0)
}

const EQ_CLAMP_DB = 6

function formatEqBand(db: number | undefined): string {
  if (db === undefined || Math.abs(db) < 0.05) return '0'
  return `${db > 0 ? '+' : ''}${db.toFixed(1)}`
}

function eqBandBar(db: number | undefined): {
  readonly leftPct: number
  readonly widthPct: number
  readonly kind: 'flat' | 'boost' | 'cut'
} {
  if (db === undefined || Math.abs(db) < 0.05) {
    return { leftPct: 50, widthPct: 0, kind: 'flat' }
  }
  const clamped = Math.max(-EQ_CLAMP_DB, Math.min(EQ_CLAMP_DB, db))
  const magPct = (Math.abs(clamped) / EQ_CLAMP_DB) * 50
  return clamped > 0
    ? { leftPct: 50, widthPct: magPct, kind: 'boost' }
    : { leftPct: 50 - magPct, widthPct: magPct, kind: 'cut' }
}

function formatPedalCount(count: number): string {
  if (count <= 0) return 'direct'
  return count === 1 ? '1 pedal' : `${count} pedals`
}

function avgBandPct(
  bins: Uint8Array,
  sampleRate: number,
  fftSize: number,
  lowHz: number,
  highHz: number
): number {
  const hzPerBin = sampleRate / fftSize
  const start = Math.max(0, Math.floor(lowHz / hzPerBin))
  const end = Math.min(bins.length - 1, Math.ceil(highHz / hzPerBin))
  if (end < start) return 0
  let sum = 0
  let count = 0
  for (let i = start; i <= end; i++) {
    sum += bins[i] ?? 0
    count++
  }
  return count > 0 ? Math.min(100, (sum / count / 255) * 100) : 0
}

/**
 * SSL-inspired vertical studio mixing console strip paired with a live
 * stereo Master VU / Peak meter, Stereo Correlation readout, and 4-band
 * mini spectrum driven by read-only `AnalyserNode` taps.
 */
export function ConsoleStrip(props: ConsoleStripProps): JSX.Element {
  const [meterL, setMeterL] = createSignal(0)
  const [meterR, setMeterR] = createSignal(0)
  const [peakL, setPeakL] = createSignal(0)
  const [peakR, setPeakR] = createSignal(0)
  const [peakDb, setPeakDb] = createSignal(-Infinity)
  const [corr, setCorr] = createSignal(1)
  const [spec4, setSpec4] = createSignal<
    readonly [number, number, number, number]
  >([0, 0, 0, 0])

  let peakHoldTimerL = 0
  let peakHoldTimerR = 0
  let heldL = 0
  let heldR = 0

  createEffect(
    () => props.playing,
    (isPlaying) => {
      if (!isPlaying) {
        setMeterL(0)
        setMeterR(0)
        setPeakL(0)
        setPeakR(0)
        setPeakDb(-Infinity)
        setCorr(1)
        setSpec4([0, 0, 0, 0])
        heldL = 0
        heldR = 0
        return
      }

      let rafId = 0
      let disposed = false
      let meter: Meter | undefined
      let splitter: ChannelSplitterNode | undefined
      let analyserL: AnalyserNode | undefined
      let analyserR: AnalyserNode | undefined
      let destNative: AudioNode | undefined

      try {
        meter = createMeter(Tone.getDestination())
        const rawCtx = Tone.getContext().rawContext as AudioContext
        destNative = Tone.getDestination().output as unknown as AudioNode
        if (
          typeof rawCtx.createAnalyser !== 'function' ||
          typeof rawCtx.createChannelSplitter !== 'function'
        ) {
          return
        }
        splitter = rawCtx.createChannelSplitter(2)
        analyserL = rawCtx.createAnalyser()
        analyserR = rawCtx.createAnalyser()
        analyserL.fftSize = 1024
        analyserR.fftSize = 1024
        destNative.connect(splitter)
        splitter.connect(analyserL, 0)
        splitter.connect(analyserR, 1)

        const bufL = new Float32Array(analyserL.fftSize)
        const bufR = new Float32Array(analyserR.fftSize)
        const freqBuf = new Uint8Array(analyserL.frequencyBinCount)
        const sr = rawCtx.sampleRate || 48_000

        const tick = (now: number) => {
          if (disposed || !analyserL || !analyserR || !meter) return
          const reading = meter.read()
          analyserL.getFloatTimeDomainData(bufL)
          analyserR.getFloatTimeDomainData(bufR)
          analyserL.getByteFrequencyData(freqBuf)

          let dot = 0
          let sqL = 0
          let sqR = 0
          for (let i = 0; i < bufL.length; i++) {
            const l = bufL[i] ?? 0
            const r = bufR[i] ?? 0
            dot += l * r
            sqL += l * l
            sqR += r * r
          }

          const dbL = reading.left
          const dbR = reading.right
          const pctL = dbToPct(dbL, MASTER_MIN_DB, MASTER_MAX_DB)
          const pctR = dbToPct(dbR, MASTER_MIN_DB, MASTER_MAX_DB)

          setMeterL(pctL)
          setMeterR(pctR)
          setPeakDb(Math.max(dbL, dbR))

          const denom = Math.sqrt(sqL * sqR)
          setCorr(denom > 1e-6 ? Math.max(-1, Math.min(1, dot / denom)) : 1)

          setSpec4([
            avgBandPct(freqBuf, sr, analyserL.fftSize, 20, 120),
            avgBandPct(freqBuf, sr, analyserL.fftSize, 120, 500),
            avgBandPct(freqBuf, sr, analyserL.fftSize, 500, 5000),
            avgBandPct(freqBuf, sr, analyserL.fftSize, 5000, 18_000),
          ])

          if (pctL >= heldL || now - peakHoldTimerL > PEAK_HOLD_MS) {
            heldL = pctL
            peakHoldTimerL = now
            setPeakL(pctL)
          }
          if (pctR >= heldR || now - peakHoldTimerR > PEAK_HOLD_MS) {
            heldR = pctR
            peakHoldTimerR = now
            setPeakR(pctR)
          }

          rafId = requestAnimationFrame(tick)
        }

        rafId = requestAnimationFrame(tick)
      } catch {
        // Ignore if Web Audio context is unavailable (e.g. headless test env).
      }

      onCleanup(() => {
        disposed = true
        if (rafId !== 0) cancelAnimationFrame(rafId)
        try {
          meter?.dispose()
          if (destNative && splitter) destNative.disconnect(splitter)
          splitter?.disconnect()
          analyserL?.disconnect()
          analyserR?.disconnect()
        } catch {
          // Ignore already-disconnected nodes.
        }
      })
    }
  )

  const channels = () => {
    const primary = PART_ORDER.flatMap((part) => {
      const strip = props.rig.parts[part]
      if (strip === undefined) return []
      return [
        {
          label: part === 'effects' ? 'FX' : part,
          role: part as string,
          strip,
        },
      ]
    })
    const layers = Object.entries(props.rig.layers ?? {}).map(
      ([name, layer]) => ({
        label: name,
        role: layer.role as string,
        strip: layer,
      })
    )
    return [...primary, ...layers]
  }
  const hasPlateReturn = () => props.rig.returns.plate !== undefined
  const returnCount = () => (hasPlateReturn() ? 3 : 2)

  const masterCompLabel = () => {
    const comp = props.rig.masterProfile?.compressor
    if (comp === null) return undefined
    if (comp === undefined) return 'Comp'
    return `Comp ${comp.ratio.toFixed(1)}:1`
  }

  const masterWarmthLabel = () => {
    const hz = props.rig.masterProfile?.warmthLowpassHz
    if (hz === null) return 'Tape Open'
    const effHz = hz ?? 14_500
    return `Tape ${(effHz / 1000).toFixed(1)}k`
  }

  const masterCeilingLabel = () => {
    const ceil = props.rig.masterProfile?.ceilingDb ?? -1
    return `Ceil ${ceil} dB`
  }

  const hasMuteSolo = () =>
    (props.soloPart ?? null) !== null || (props.mutedParts?.size ?? 0) > 0

  const isChorusBloom = () => props.spotlight?.sectionKind === 'peak'

  return (
    <section class="console-strip-section" aria-label="Studio mixing console">
      <div class="console-strip-head">
        <h2>Mixing Console</h2>
        <div class="console-spotlight-row">
          <Show when={props.spotlight?.leadActive}>
            <span class="console-spotlight-pill lead">LEAD POCKET</span>
          </Show>
          <Show when={props.spotlight?.bassSolo}>
            <span class="console-spotlight-pill bass">BASS SOLO</span>
          </Show>
          <Show when={props.spotlight?.drumBreak}>
            <span class="console-spotlight-pill drums">DRUM BREAK</span>
          </Show>
          <Show when={isChorusBloom()}>
            <span class="console-spotlight-pill chorus">CHORUS BLOOM</span>
          </Show>
          <Show when={hasMuteSolo() && props.onResetMuteSolo !== undefined}>
            <button
              type="button"
              class="console-ms-reset"
              onClick={() => props.onResetMuteSolo?.()}
            >
              Reset M/S
            </button>
          </Show>
        </div>
        <span class="dj-mono console-strip-sub">
          {channels().length} strips · {returnCount()} returns · master stereo
          bus
        </span>
      </div>

      <div
        class="console-strip-grid"
        style={{ '--console-cols': String(channels().length) }}
      >
        <For each={channels()}>
          {({ label, role, strip }) => {
            const isMuted = () => {
              const solo = props.soloPart ?? null
              return solo !== null
                ? role !== solo
                : (props.mutedParts?.has(role) ?? false)
            }
            const isSolo = () => props.soloPart === role
            const isLit = () =>
              props.playing && !isMuted() && props.activeParts.has(role)
            const panPct = () => ((strip.channel.pan + 1) / 2) * 100
            const insertCount = () => strip.channel.inserts?.length ?? 0
            const revDb = () => strip.channel.sends?.['reverb']
            const pltDb = () => strip.channel.sends?.['plate']
            const dlyDb = () => strip.channel.sends?.['delay']
            const gritVal = () => strip.channel.grit ?? 0
            const crushVal = () => strip.channel.crush ?? 0
            const hasGrit = () => gritVal() > 0.05
            const hasCrush = () => crushVal() > 0.05
            const duckDb = () => strip.channel.duck ?? 0
            const eq = () => strip.channel.eq
            const lowBar = () => eqBandBar(eq()?.lowDb)
            const midBar = () => eqBandBar(eq()?.midDb)
            const highBar = () => eqBandBar(eq()?.highDb)
            const driveKind = () =>
              hasCrush() ? 'crush' : hasGrit() ? 'grit' : 'off'
            const drivePct = () =>
              hasCrush()
                ? Math.min(100, Math.round(crushVal() * 100))
                : hasGrit()
                  ? Math.min(100, Math.round(gritVal() * 100))
                  : 0
            const duckPct = () =>
              duckDb() > 0.1 ? Math.min(100, (duckDb() / 12) * 100) : 0

            return (
              <div
                class={{
                  'console-channel': true,
                  lit: isLit(),
                  muted: isMuted(),
                }}
              >
                <div class="console-ch-top">
                  <span class={{ 'daw-led': true, lit: isLit() }} />
                  <span class="console-ch-name">{label}</span>
                  <div class="console-ms-group">
                    <button
                      type="button"
                      class={{
                        'console-ms-btn': true,
                        mute: true,
                        active:
                          (props.soloPart ?? null) === null &&
                          (props.mutedParts?.has(role) ?? false),
                      }}
                      title={`Mute ${role}`}
                      onClick={() => props.onToggleMute?.(role)}
                    >
                      M
                    </button>
                    <button
                      type="button"
                      class={{
                        'console-ms-btn': true,
                        solo: true,
                        active: isSolo(),
                      }}
                      title={`Solo ${role}`}
                      onClick={() => props.onToggleSolo?.(role)}
                    >
                      S
                    </button>
                  </div>
                </div>

                {/* 1. SSL EQ Module (L / M / H center-zero boost/cut) */}
                <div class="console-eq-section dj-mono" aria-label="Channel EQ">
                  <div class="console-eq-band">
                    <span class="console-eq-lbl">L</span>
                    <div class="console-eq-bar">
                      <span class="console-eq-zero" aria-hidden="true" />
                      <span
                        class={{
                          'console-eq-fill': true,
                          boost: lowBar().kind === 'boost',
                          cut: lowBar().kind === 'cut',
                        }}
                        style={{
                          left: `${lowBar().leftPct}%`,
                          width: `${lowBar().widthPct}%`,
                        }}
                      />
                    </div>
                    <strong
                      class={{
                        'console-eq-val': true,
                        flat: lowBar().kind === 'flat',
                        boost: lowBar().kind === 'boost',
                        cut: lowBar().kind === 'cut',
                      }}
                    >
                      {formatEqBand(eq()?.lowDb)}
                    </strong>
                  </div>
                  <div class="console-eq-band">
                    <span class="console-eq-lbl">M</span>
                    <div class="console-eq-bar">
                      <span class="console-eq-zero" aria-hidden="true" />
                      <span
                        class={{
                          'console-eq-fill': true,
                          boost: midBar().kind === 'boost',
                          cut: midBar().kind === 'cut',
                        }}
                        style={{
                          left: `${midBar().leftPct}%`,
                          width: `${midBar().widthPct}%`,
                        }}
                      />
                    </div>
                    <strong
                      class={{
                        'console-eq-val': true,
                        flat: midBar().kind === 'flat',
                        boost: midBar().kind === 'boost',
                        cut: midBar().kind === 'cut',
                      }}
                    >
                      {formatEqBand(eq()?.midDb)}
                    </strong>
                  </div>
                  <div class="console-eq-band">
                    <span class="console-eq-lbl">H</span>
                    <div class="console-eq-bar">
                      <span class="console-eq-zero" aria-hidden="true" />
                      <span
                        class={{
                          'console-eq-fill': true,
                          boost: highBar().kind === 'boost',
                          cut: highBar().kind === 'cut',
                        }}
                        style={{
                          left: `${highBar().leftPct}%`,
                          width: `${highBar().widthPct}%`,
                        }}
                      />
                    </div>
                    <strong
                      class={{
                        'console-eq-val': true,
                        flat: highBar().kind === 'flat',
                        boost: highBar().kind === 'boost',
                        cut: highBar().kind === 'cut',
                      }}
                    >
                      {formatEqBand(eq()?.highDb)}
                    </strong>
                  </div>
                </div>

                {/* 2. SSL Dynamics Module (Parallel Drive + Sidechain) */}
                <div class="console-dyn-section" aria-label="Channel dynamics">
                  <div
                    class={{
                      'console-dyn-row': true,
                      idle: driveKind() === 'off',
                    }}
                  >
                    <span>
                      {driveKind() === 'crush'
                        ? 'CRUSH'
                        : driveKind() === 'grit'
                          ? 'GRIT'
                          : 'DRV'}
                    </span>
                    <div
                      class={{
                        'console-mini-bar': true,
                        crush: driveKind() === 'crush',
                        grit: driveKind() === 'grit',
                      }}
                    >
                      <span style={{ width: `${drivePct()}%` }} />
                    </div>
                    <strong class="dj-mono">
                      {driveKind() === 'off' ? 'off' : `${drivePct()}%`}
                    </strong>
                  </div>
                  <div
                    class={{
                      'console-dyn-row': true,
                      idle: duckDb() <= 0.1,
                    }}
                  >
                    <span>SC</span>
                    <div class="console-mini-bar sc">
                      <span style={{ width: `${duckPct()}%` }} />
                    </div>
                    <strong class="dj-mono">
                      {duckDb() <= 0.1 ? 'off' : `-${Math.round(duckDb())} dB`}
                    </strong>
                  </div>
                </div>

                {/* 3. Aux Sends */}
                <div class="console-sends">
                  <div class="console-send-row">
                    <span>REV</span>
                    <div class="console-mini-bar">
                      <span style={{ width: `${sendToPct(revDb())}%` }} />
                    </div>
                    <strong class="dj-mono">{formatSend(revDb())}</strong>
                  </div>
                  <Show when={hasPlateReturn()}>
                    <div class="console-send-row">
                      <span>PLT</span>
                      <div class="console-mini-bar plt">
                        <span style={{ width: `${sendToPct(pltDb())}%` }} />
                      </div>
                      <strong class="dj-mono">{formatSend(pltDb())}</strong>
                    </div>
                  </Show>
                  <div class="console-send-row">
                    <span>DLY</span>
                    <div class="console-mini-bar dly">
                      <span style={{ width: `${sendToPct(dlyDb())}%` }} />
                    </div>
                    <strong class="dj-mono">{formatSend(dlyDb())}</strong>
                  </div>
                </div>

                {/* 4. Pan */}
                <div class="console-pan-row">
                  <span>PAN</span>
                  <div class="daw-pan-track">
                    <span
                      class="daw-pan-dot"
                      style={{ left: `${panPct()}%` }}
                    />
                  </div>
                  <strong class="dj-mono">
                    {Math.abs(strip.channel.pan) < 0.03
                      ? 'C'
                      : strip.channel.pan < 0
                        ? `L${Math.round(Math.abs(strip.channel.pan) * 100)}`
                        : `R${Math.round(strip.channel.pan * 100)}`}
                  </strong>
                </div>

                {/* 5. Aligned Fader with hardware scale ticks */}
                <div class="console-fader-wrap">
                  <div class="console-fader-ticks" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                    <i />
                    <i />
                  </div>
                  <div class="console-fader-track">
                    <div
                      class="console-fader-fill"
                      style={{
                        height: `${dbToPct(strip.channel.level, -36, 6)}%`,
                      }}
                    />
                    <div
                      class="console-fader-cap"
                      style={{
                        bottom: `${dbToPct(strip.channel.level, -36, 6)}%`,
                      }}
                    />
                  </div>
                </div>

                {/* 6. Readout & Insert Count */}
                <div class="console-ch-foot dj-mono">
                  <strong>{formatDb(strip.channel.level)}</strong>
                  <span>{formatPedalCount(insertCount())}</span>
                </div>
              </div>
            )
          }}
        </For>

        <div class="console-master">
          <div class="console-ch-top">
            <span class={{ 'daw-led': true, lit: props.playing }} />
            <span class="console-ch-name">Master</span>
          </div>

          <div class="console-vu-pair">
            <div class="console-vu-col">
              <div class="console-vu-track">
                <div
                  class="console-vu-fill"
                  style={{ height: `${meterL()}%` }}
                />
                <span
                  class="console-vu-peak"
                  style={{ bottom: `${peakL()}%` }}
                />
              </div>
              <span class="dj-mono">L</span>
            </div>
            <div class="console-vu-col">
              <div class="console-vu-track">
                <div
                  class="console-vu-fill"
                  style={{ height: `${meterR()}%` }}
                />
                <span
                  class="console-vu-peak"
                  style={{ bottom: `${peakR()}%` }}
                />
              </div>
              <span class="dj-mono">R</span>
            </div>
          </div>

          <div
            class="console-corr-row dj-mono"
            title="Stereo correlation (-1..+1)"
          >
            <span>CORR</span>
            <div class="console-corr-track">
              <span
                class="console-corr-dot"
                style={{ left: `${((corr() + 1) / 2) * 100}%` }}
              />
            </div>
            <strong>{corr().toFixed(2)}</strong>
          </div>

          <div class="console-spec4" aria-label="4-band master spectrum">
            <div class="console-spec4-col">
              <div class="console-spec4-track">
                <span style={{ height: `${spec4()[0]}%` }} />
              </div>
              <span>SUB</span>
            </div>
            <div class="console-spec4-col">
              <div class="console-spec4-track">
                <span style={{ height: `${spec4()[1]}%` }} />
              </div>
              <span>LM</span>
            </div>
            <div class="console-spec4-col">
              <div class="console-spec4-track">
                <span style={{ height: `${spec4()[2]}%` }} />
              </div>
              <span>PRS</span>
            </div>
            <div class="console-spec4-col">
              <div class="console-spec4-track">
                <span style={{ height: `${spec4()[3]}%` }} />
              </div>
              <span>AIR</span>
            </div>
          </div>

          <div class="console-master-readout dj-mono">
            <strong>{formatDb(peakDb())}</strong>
            <span>Vol {formatDb(props.volume)}</span>
          </div>

          <div class="console-master-badges">
            <Show when={masterCompLabel()}>
              {(label) => <span class="console-badge">{label()}</span>}
            </Show>
            <span class="console-badge">{masterWarmthLabel()}</span>
            <span class="console-badge ceiling">{masterCeilingLabel()}</span>
          </div>
        </div>
      </div>
    </section>
  )
}
