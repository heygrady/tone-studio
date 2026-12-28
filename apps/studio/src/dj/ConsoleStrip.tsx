import type { Rig } from '@heygrady/tone-session'
import type { JSX } from '@solidjs/web'
import { createEffect, createSignal, For, onCleanup } from 'solid-js'
import * as Tone from 'tone'
import { formatDb, formatDuck, formatSend } from '../shared/format.js'
import './dawRack.css'

export interface ConsoleStripProps {
  readonly rig: Rig
  readonly playing: boolean
  readonly activeParts: ReadonlySet<string>
  readonly volume: number
}

const PART_ORDER = ['drums', 'bass', 'chords', 'arp', 'lead'] as const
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

function linearToDb(amp: number): number {
  if (amp <= 0.00001) return -Infinity
  return 20 * Math.log10(amp)
}

/**
 * SSL-inspired vertical studio mixing console strip paired with a live
 * stereo Master VU / Peak meter driven by a read-only `AnalyserNode`
 * tapped from `Tone.getDestination()` only while playback is active.
 */
export function ConsoleStrip(props: ConsoleStripProps): JSX.Element {
  const [meterL, setMeterL] = createSignal(0)
  const [meterR, setMeterR] = createSignal(0)
  const [peakL, setPeakL] = createSignal(0)
  const [peakR, setPeakR] = createSignal(0)
  const [peakDb, setPeakDb] = createSignal(-Infinity)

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
        heldL = 0
        heldR = 0
        return
      }

      let rafId = 0
      let disposed = false
      let splitter: ChannelSplitterNode | undefined
      let analyserL: AnalyserNode | undefined
      let analyserR: AnalyserNode | undefined
      let destNative: AudioNode | undefined

      try {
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
        analyserL.fftSize = 256
        analyserR.fftSize = 256
        destNative.connect(splitter)
        splitter.connect(analyserL, 0)
        splitter.connect(analyserR, 1)

        const bufL = new Float32Array(analyserL.fftSize)
        const bufR = new Float32Array(analyserR.fftSize)

        const tick = (now: number) => {
          if (disposed || !analyserL || !analyserR) return
          analyserL.getFloatTimeDomainData(bufL)
          analyserR.getFloatTimeDomainData(bufR)

          let maxL = 0
          let maxR = 0
          for (let i = 0; i < bufL.length; i++) {
            const al = Math.abs(bufL[i] ?? 0)
            const ar = Math.abs(bufR[i] ?? 0)
            if (al > maxL) maxL = al
            if (ar > maxR) maxR = ar
          }

          const dbL = linearToDb(maxL)
          const dbR = linearToDb(maxR)
          const pctL = dbToPct(dbL, MASTER_MIN_DB, MASTER_MAX_DB)
          const pctR = dbToPct(dbR, MASTER_MIN_DB, MASTER_MAX_DB)

          setMeterL(pctL)
          setMeterR(pctR)
          setPeakDb(Math.max(dbL, dbR))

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

  const channels = () =>
    PART_ORDER.flatMap((part) => {
      const strip = props.rig.parts[part]
      if (strip === undefined) return []
      return [{ part, strip }]
    })

  return (
    <section class="console-strip-section" aria-label="Studio mixing console">
      <div class="console-strip-head">
        <h2>Mixing Console</h2>
        <span class="dj-mono console-strip-sub">
          {channels().length} strips · dual returns · master stereo bus
        </span>
      </div>

      <div class="console-strip-grid">
        <For each={channels()}>
          {({ part, strip }) => {
            const isLit = () => props.playing && props.activeParts.has(part)
            const panPct = () => ((strip.channel.pan + 1) / 2) * 100
            const insertCount = () => strip.channel.inserts?.length ?? 0
            const revDb = () => strip.channel.sends?.['reverb']
            const pltDb = () => strip.channel.sends?.['plate']
            const dlyDb = () => strip.channel.sends?.['delay']

            return (
              <div
                class={{
                  'console-channel': true,
                  lit: isLit(),
                }}
              >
                <div class="console-ch-top">
                  <span class={{ 'daw-led': true, lit: isLit() }} />
                  <span class="console-ch-name">{part}</span>
                </div>

                <div class="console-sends">
                  <div class="console-send-row">
                    <span>REV</span>
                    <div class="console-mini-bar">
                      <span style={{ width: `${sendToPct(revDb())}%` }} />
                    </div>
                    <strong class="dj-mono">{formatSend(revDb())}</strong>
                  </div>
                  <div class="console-send-row">
                    <span>PLT</span>
                    <div class="console-mini-bar plt">
                      <span style={{ width: `${sendToPct(pltDb())}%` }} />
                    </div>
                    <strong class="dj-mono">{formatSend(pltDb())}</strong>
                  </div>
                  <div class="console-send-row">
                    <span>DLY</span>
                    <div class="console-mini-bar dly">
                      <span style={{ width: `${sendToPct(dlyDb())}%` }} />
                    </div>
                    <strong class="dj-mono">{formatSend(dlyDb())}</strong>
                  </div>
                </div>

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

                <div class="console-fader-wrap">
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

                <div class="console-ch-foot dj-mono">
                  <strong>{formatDb(strip.channel.level)}</strong>
                  <span>
                    SC {formatDuck(strip.channel.duck)} · {insertCount()} FX
                  </span>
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

          <div class="console-master-readout dj-mono">
            <strong>{formatDb(peakDb())}</strong>
            <span>Vol {formatDb(props.volume)}</span>
          </div>

          <div class="console-master-badges">
            <span class="console-badge">Comp</span>
            <span class="console-badge">Tape 14.5k</span>
            <span class="console-badge ceiling">Ceil -1 dB</span>
          </div>
        </div>
      </div>
    </section>
  )
}
