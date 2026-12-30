import type { AudioHealthSnapshot } from '@heygrady/tone-core'
import type { DeckMixerSnapshot } from '@heygrady/tone-mixer'
import {
  WASM_SYNTH_BUNDLE_BYTES,
  WASM_SYNTH_BUNDLE_LABEL,
} from '@heygrady/tone-rack-wasm'
import type { BarInspection } from '@heygrady/tone-song'
import type { JSX } from '@solidjs/web'
import { createMemo, createSignal, For, Show } from 'solid-js'
import {
  DJ_STATIONS,
  DJ_TELEMETRY_TAGS,
  DJ_TRACK_LENGTHS,
  type DjSnapshot,
  type DjStationId,
  type DjTelemetryEvent,
  type DjTelemetryTag,
  formatTelemetryJsonl,
  TRANSITION_LABELS,
} from './djAdapter.js'

export type DjEngineMode = 'wasm' | 'webaudio'
export type DjVisualSync = 'audio' | 'lookahead'

export interface TransportBarProps {
  readonly playing: boolean
  readonly volume: number
  readonly snapshot: DjSnapshot
  readonly plan?: BarInspection | undefined
  readonly deckMixerSnapshot?: DeckMixerSnapshot | undefined
  readonly playheadBar?: number | undefined
  readonly healthSnapshot?: AudioHealthSnapshot | undefined
  readonly engineMode: DjEngineMode
  readonly visualSync: DjVisualSync
  readonly wasmStatus: 'idle' | 'loading' | 'ready' | 'unavailable'
  readonly needsAudioGesture?: boolean | undefined
  readonly reconnecting?: boolean | undefined
  readonly telemetryCount: number
  readonly telemetryEvents: readonly DjTelemetryEvent[]
  readonly onTogglePlay: () => void
  readonly onResumeAudio?: (() => void) | undefined
  readonly onNextTrack: () => void
  readonly onSelectStation: (id: DjStationId) => void
  readonly onToggleAutoRotate: () => void
  readonly variableLength: boolean
  readonly onSelectAutoLength: () => void
  readonly onSelectBarsPerTrack: (bars: number) => void
  readonly onSelectEngineMode: (mode: DjEngineMode) => void
  readonly onSelectVisualSync: (mode: DjVisualSync) => void
  readonly onVolumeChange: (db: number) => void
  readonly onSubmitFeedback: (
    tags: readonly DjTelemetryTag[],
    note: string
  ) => DjTelemetryEvent
}

const WASM_SHORT_LABEL = `WASM ${(WASM_SYNTH_BUNDLE_BYTES / 1000).toFixed(1)}KB`
const WASM_CORE_LIST =
  'va-supersaw / fm-dx / wavetable / mono-bass / mono-lead / plucked-string / drawbar-organ'

function formatSectionLabel(role: string, compact = false): string {
  switch (role) {
    case 'intro':
      return compact ? 'INT' : 'INTRO'
    case 'overture':
      return compact ? 'OVER' : 'OVERTURE'
    case 'verse':
      return compact ? 'VRS' : 'VERSE'
    case 'pre-chorus':
      return 'PRE'
    case 'build':
      return compact ? 'BLD' : 'BUILD'
    case 'peak':
      return 'PEAK'
    case 'vamp':
      return 'VAMP'
    case 'bridge':
      return compact ? 'BRDG' : 'BRIDGE'
    case 'solo':
      return 'SOLO'
    case 'breakdown':
      return compact ? 'BRK' : 'BREAK'
    case 'reprise':
      return compact ? 'REPR' : 'REPRISE'
    case 'outro':
      return compact ? 'OUT' : 'OUTRO'
    case 'coda':
      return 'CODA'
    default:
      return role.toUpperCase()
  }
}

function formatModulationBadge(
  plan: BarInspection | undefined
): string | undefined {
  if (plan === undefined) return undefined
  const shift = plan.keyShift
  const hasShift = shift !== undefined && shift !== 0
  const hasMode = plan.modeShift !== undefined
  if (!hasShift && !hasMode) return undefined
  if (hasShift) {
    const sign = shift > 0 ? '+' : ''
    return `MOD ${sign}${shift}`
  }
  return 'MOD'
}

export function TransportBar(props: TransportBarProps): JSX.Element {
  const [popoverOpen, setPopoverOpen] = createSignal(false)
  const [selectedTags, setSelectedTags] = createSignal<
    ReadonlySet<DjTelemetryTag>
  >(new Set())
  const [note, setNote] = createSignal('')
  const [toast, setToast] = createSignal<string | undefined>(undefined)

  let toastTimer: ReturnType<typeof setTimeout> | undefined
  const flash = (msg: string) => {
    if (toastTimer !== undefined) clearTimeout(toastTimer)
    setToast(msg)
    toastTimer = setTimeout(() => setToast(undefined), 2800)
  }

  const trackBars = createMemo(() => {
    const sum = props.snapshot.current.sheet.sections.reduce(
      (acc, s) => acc + s.bars,
      0
    )
    return Math.max(1, sum > 0 ? sum : props.snapshot.trackBars)
  })

  const visibleSections = createMemo(() => {
    const maxBars = trackBars()
    const out: Array<{
      readonly name: string
      readonly role: string
      readonly startBar: number
      readonly endBar: number
      readonly widthPct: number
      readonly label: string
    }> = []
    for (const span of props.snapshot.current.sections) {
      if (span.startBar >= maxBars) break
      const endBar = Math.min(maxBars, span.startBar + span.bars)
      const bars = endBar - span.startBar
      if (bars <= 0) continue
      const widthPct = (bars / maxBars) * 100
      out.push({
        name: span.name,
        role: span.role,
        startBar: span.startBar,
        endBar,
        widthPct,
        label: formatSectionLabel(span.role, widthPct < 12),
      })
    }
    return out
  })

  const transitionStartBar = createMemo(() =>
    Math.max(0, Math.min(trackBars(), props.snapshot.transitionStartBar))
  )

  const transitionEndBar = createMemo(() =>
    Math.max(
      transitionStartBar(),
      Math.min(trackBars(), props.snapshot.transitionEndBar)
    )
  )

  const transitionLeftPct = createMemo(
    () => (transitionStartBar() / trackBars()) * 100
  )

  const transitionZonePct = createMemo(() =>
    Math.min(
      100 - transitionLeftPct(),
      ((transitionEndBar() - transitionStartBar()) / trackBars()) * 100
    )
  )

  const effectiveBar = createMemo(() => {
    const pos = props.playheadBar
    if (props.playing && pos !== undefined && Number.isFinite(pos)) {
      return Math.max(0, pos)
    }
    return Math.max(0, props.snapshot.barInTrack)
  })

  const displayBarIndex = createMemo(() =>
    Math.min(trackBars() - 1, Math.floor(effectiveBar()))
  )

  const isCrossfading = createMemo(() => {
    const phase = props.deckMixerSnapshot?.phase
    if (phase === 'CROSSFADING_TO_B' || phase === 'CROSSFADING_TO_A') {
      return true
    }
    return displayBarIndex() >= transitionStartBar()
  })

  const barsUntilMix = createMemo(() =>
    Math.max(0, transitionStartBar() - displayBarIndex())
  )

  const progressPct = createMemo(() =>
    Math.min(100, Math.max(0, (effectiveBar() / trackBars()) * 100))
  )

  const toggleTag = (tag: DjTelemetryTag) => {
    setSelectedTags((prev) => {
      const next = new Set(prev)
      if (next.has(tag)) next.delete(tag)
      else next.add(tag)
      return next
    })
  }

  const submitBad = () => {
    const event = props.onSubmitFeedback([...selectedTags()], note().trim())
    setNote('')
    setSelectedTags(new Set<DjTelemetryTag>())
    flash(`Saved snapshot for Track #${event.track.index}`)
  }

  const copyLatestReplay = async () => {
    const latest = props.telemetryEvents[0]
    if (latest === undefined) {
      flash('No telemetry snapshots yet')
      return
    }
    try {
      await navigator.clipboard.writeText(latest.replayCommand)
      flash('Copied replay command')
    } catch {
      flash('Clipboard unavailable')
    }
  }

  const copyLatestJson = async () => {
    const latest = props.telemetryEvents[0]
    if (latest === undefined) {
      flash('No telemetry snapshots yet')
      return
    }
    try {
      await navigator.clipboard.writeText(
        JSON.stringify(latest.payload, null, 2)
      )
      flash('Copied latest JSON')
    } catch {
      flash('Clipboard unavailable')
    }
  }

  const downloadJsonl = () => {
    if (props.telemetryEvents.length === 0) {
      flash('No telemetry snapshots yet')
      return
    }
    const blob = new Blob([formatTelemetryJsonl(props.telemetryEvents)], {
      type: 'application/x-ndjson',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'dj-telemetry.jsonl'
    link.click()
    URL.revokeObjectURL(url)
    flash(`Downloaded ${props.telemetryEvents.length} events`)
  }

  return (
    <header class="dj-deck" aria-label="DJ transport and station console">
      {/* Band 1: Primary Transport + Full-Width Now Playing Readout */}
      <div class="dj-deck-primary">
        <div class="dj-transport-actions">
          <button
            type="button"
            class={{ 'dj-play-btn': true, playing: props.playing }}
            aria-label={props.playing ? 'Pause' : 'Play'}
            onClick={() => props.onTogglePlay()}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                d={props.playing ? 'M8 6v12M16 6v12' : 'M9 6l10 6-10 6z'}
                stroke-width={props.playing ? 2.4 : 2}
              />
            </svg>
          </button>

          <button
            type="button"
            class="dj-skip-btn"
            onClick={() => props.onNextTrack()}
            title="Skip to next track at the next phrase boundary"
          >
            <span>Next Track</span>
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M4 5l7 5-7 5V5zm8 0l5 5-5 5V5zm5 0v10" />
            </svg>
          </button>
        </div>

        <div class="dj-lcd" aria-live="polite">
          <div class="dj-lcd-head">
            <div class="dj-lcd-identity">
              <span class="dj-lcd-title">
                Track #{props.snapshot.current.index} ·{' '}
                {props.snapshot.station.label}
              </span>
              <span class="dj-lcd-sub">
                {props.snapshot.current.style} · {props.snapshot.current.form}
              </span>
            </div>

            <div class="dj-lcd-specs dj-mono">
              <span class="dj-lcd-key">
                {props.plan?.key ?? props.snapshot.current.key}
                <Show when={formatModulationBadge(props.plan)}>
                  {(mod) => <span class="dj-lcd-mod">{mod()}</span>}
                </Show>
              </span>
              <span class="dj-lcd-bpm">{props.snapshot.current.tempo} BPM</span>
            </div>
          </div>

          <div class="dj-progress-track">
            <For each={visibleSections()}>
              {(span) => (
                <div
                  class={{
                    'dj-progress-seg': true,
                    peak: span.role === 'peak' || span.role === 'reprise',
                    build: span.role === 'build' || span.role === 'pre-chorus',
                    breakdown: span.role === 'breakdown',
                    solo: span.role === 'solo',
                    bridge: span.role === 'bridge',
                    vamp: span.role === 'vamp',
                    overture: span.role === 'overture',
                    coda: span.role === 'coda',
                  }}
                  style={{
                    width: `${span.widthPct}%`,
                  }}
                  title={`${span.name} (${span.role}) · bars ${span.startBar + 1}–${span.endBar}`}
                >
                  <Show when={span.widthPct >= 7.5}>
                    <span class="dj-progress-seg-label dj-mono">
                      {span.label}
                    </span>
                  </Show>
                </div>
              )}
            </For>
            <div
              class="dj-progress-transition"
              style={{
                left: `${transitionLeftPct()}%`,
                width: `${transitionZonePct()}%`,
              }}
              title={`Transition zone (bars ${transitionStartBar() + 1}–${transitionEndBar()}): ${TRANSITION_LABELS[props.snapshot.next.transitionStyle]}`}
            />
            <div
              class="dj-progress-fill"
              style={{ width: `${progressPct()}%` }}
            />
          </div>

          <div class="dj-progress-labels dj-mono">
            <span>
              Bar {displayBarIndex() + 1} / {trackBars()}
            </span>
            <span
              class={{
                'transition-alert': isCrossfading(),
              }}
            >
              {isCrossfading()
                ? `Crossfading ${TRANSITION_LABELS[props.snapshot.next.transitionStyle]} (A↔B) → Track #${props.snapshot.next.index}`
                : `Mix in ${barsUntilMix()}b · ${props.snapshot.next.keyRelation}`}
            </span>
          </div>
        </div>
      </div>

      {/* Band 2: Station Tuner Presets */}
      <div class="dj-deck-tuner" role="group" aria-label="Radio stations">
        <div class="dj-station-strip">
          <For each={DJ_STATIONS}>
            {(station) => (
              <button
                type="button"
                class={{
                  'dj-station-btn': true,
                  active: props.snapshot.station.id === station.id,
                }}
                aria-pressed={
                  props.snapshot.station.id === station.id ? 'true' : 'false'
                }
                title={station.tagline}
                onClick={() => props.onSelectStation(station.id)}
              >
                <span class="dj-station-name">{station.shortLabel}</span>
                <span class="dj-station-bpm dj-mono">{station.baseTempo}</span>
              </button>
            )}
          </For>

          <button
            type="button"
            class={{
              'dj-station-btn': true,
              'dj-drift-btn': true,
              active: props.snapshot.autoRotate.enabled,
            }}
            aria-pressed={props.snapshot.autoRotate.enabled ? 'true' : 'false'}
            title={
              props.snapshot.autoRotate.enabled
                ? `Auto-rotating stations every ${props.snapshot.autoRotate.everyTracks} tracks (${props.snapshot.autoRotate.tracksRemaining === 0 ? 'next track' : `in ${props.snapshot.autoRotate.tracksRemaining}t`}). Click to lock current station.`
                : 'Station locked. Click to auto-rotate every 3 tracks.'
            }
            onClick={() => props.onToggleAutoRotate()}
          >
            <span>Drift</span>
            <span class="dj-station-bpm dj-mono">
              {props.snapshot.autoRotate.enabled
                ? props.snapshot.autoRotate.tracksRemaining === 0
                  ? 'next'
                  : `${props.snapshot.autoRotate.tracksRemaining}/${props.snapshot.autoRotate.everyTracks}`
                : 'lock'}
            </span>
          </button>
        </div>
      </div>

      {/* Band 3: Studio Utility Controls (Segmented Switches, Volume, Health & Flag) */}
      <div class="dj-deck-controls">
        <div class="dj-control-groups">
          <div class="dj-seg-group" role="group" aria-label="Synth engine">
            <span class="dj-control-label">Engine</span>
            <div class="dj-seg">
              <button
                type="button"
                class={{
                  'dj-seg-btn': true,
                  active: props.engineMode === 'wasm',
                }}
                aria-pressed={props.engineMode === 'wasm' ? 'true' : 'false'}
                title={
                  props.wasmStatus === 'ready'
                    ? `${WASM_SYNTH_BUNDLE_LABEL} Rust/WASM AudioWorklet active (${WASM_CORE_LIST})`
                    : props.wasmStatus === 'loading'
                      ? 'Loading tone_synth.wasm AudioWorklet…'
                      : props.wasmStatus === 'unavailable'
                        ? 'AudioWorklet unavailable — falling back to Web Audio'
                        : `Will boot ${WASM_SYNTH_BUNDLE_LABEL} Rust/WASM AudioWorklet on play (${WASM_CORE_LIST})`
                }
                onClick={() => props.onSelectEngineMode('wasm')}
              >
                {WASM_SHORT_LABEL}
              </button>
              <button
                type="button"
                class={{
                  'dj-seg-btn': true,
                  active: props.engineMode === 'webaudio',
                }}
                aria-pressed={
                  props.engineMode === 'webaudio' ? 'true' : 'false'
                }
                onClick={() => props.onSelectEngineMode('webaudio')}
              >
                Web Audio
              </button>
            </div>
          </div>

          <div class="dj-seg-group" role="group" aria-label="Visual sync">
            <span class="dj-control-label">Sync</span>
            <div class="dj-seg">
              <button
                type="button"
                class={{
                  'dj-seg-btn': true,
                  active: props.visualSync === 'audio',
                }}
                aria-pressed={props.visualSync === 'audio' ? 'true' : 'false'}
                title="Delay keyboard and pad highlights to match speaker playback (~300ms lookahead compensation)"
                onClick={() => props.onSelectVisualSync('audio')}
              >
                Audio
              </button>
              <button
                type="button"
                class={{
                  'dj-seg-btn': true,
                  active: props.visualSync === 'lookahead',
                }}
                aria-pressed={
                  props.visualSync === 'lookahead' ? 'true' : 'false'
                }
                title="Show notes immediately when scheduled (300ms ahead of audio)"
                onClick={() => props.onSelectVisualSync('lookahead')}
              >
                Ahead
              </button>
            </div>
          </div>

          <div class="dj-seg-group" role="group" aria-label="Track length">
            <span class="dj-control-label">Length</span>
            <div class="dj-seg">
              <button
                type="button"
                class={{
                  'dj-seg-btn': true,
                  active: props.variableLength,
                }}
                aria-pressed={props.variableLength ? 'true' : 'false'}
                title="Organic variable track length (32–64 bars by journey energy)"
                onClick={() => props.onSelectAutoLength()}
              >
                Auto
              </button>
              <For each={DJ_TRACK_LENGTHS}>
                {(bars) => (
                  <button
                    type="button"
                    class={{
                      'dj-seg-btn': true,
                      'dj-mono': true,
                      active:
                        !props.variableLength &&
                        props.snapshot.barsPerTrack === bars,
                    }}
                    aria-pressed={
                      !props.variableLength &&
                      props.snapshot.barsPerTrack === bars
                        ? 'true'
                        : 'false'
                    }
                    onClick={() => props.onSelectBarsPerTrack(bars)}
                  >
                    {bars}b
                  </button>
                )}
              </For>
            </div>
          </div>

          <label class="dj-vol-control">
            <span class="dj-control-label">Volume</span>
            <input
              type="range"
              min={-24}
              max={2}
              step={1}
              value={props.volume}
              onInput={(event) =>
                props.onVolumeChange(Number(event.currentTarget.value))
              }
            />
            <strong class="dj-vol-val dj-mono">
              {props.volume > 0 ? `+${props.volume}` : props.volume} dB
            </strong>
          </label>
        </div>

        <div class="dj-status-actions">
          <Show when={props.reconnecting}>
            <span
              class="dj-sync-badge dj-mono"
              title="Dev server is applying an update — playback state is saved and will resume automatically"
            >
              Syncing update…
            </span>
          </Show>

          <Show when={props.needsAudioGesture}>
            <button
              type="button"
              class="dj-resume-btn"
              title="Browser paused audio after reload — click or press any key to resume"
              onClick={() => props.onResumeAudio?.()}
            >
              Resume audio
            </button>
          </Show>

          <span
            class={{
              'dj-health-badge': true,
              'dj-mono': true,
              ok: (props.healthSnapshot?.state ?? 'ok') === 'ok',
              warn: props.healthSnapshot?.state === 'warn',
              dropout: props.healthSnapshot?.state === 'dropout',
            }}
            title={
              props.healthSnapshot === undefined
                ? 'Audio health monitor standby'
                : `Peak: ${Number.isFinite(props.healthSnapshot.peakDb) ? `${props.healthSnapshot.peakDb.toFixed(1)} dB` : '-∞ dB'} · Nodes: ${props.healthSnapshot.activeNodes} · Context: ${props.healthSnapshot.contextState}`
            }
          >
            <span class="dj-health-dot" aria-hidden="true" />
            {(props.healthSnapshot?.state ?? 'ok').toUpperCase()}
          </span>

          <button
            type="button"
            class={{ 'dj-bad-btn': true, open: popoverOpen() }}
            aria-expanded={popoverOpen() ? 'true' : 'false'}
            onClick={() => setPopoverOpen((open) => !open)}
          >
            Sounds Bad ({props.telemetryCount})
          </button>
        </div>
      </div>

      <Show when={popoverOpen()}>
        <div class="dj-popover" role="dialog" aria-label="Sound telemetry">
          <div class="dj-popover-header">
            <span>Capture Track #{props.snapshot.current.index} Issue</span>
            <button
              type="button"
              class="pill compact"
              onClick={() => setPopoverOpen(false)}
            >
              ×
            </button>
          </div>

          <div class="pill-row wrap">
            <For each={DJ_TELEMETRY_TAGS}>
              {(tag) => (
                <button
                  type="button"
                  class={{
                    pill: true,
                    compact: true,
                    muted: selectedTags().has(tag),
                  }}
                  onClick={() => toggleTag(tag)}
                >
                  {tag}
                </button>
              )}
            </For>
          </div>

          <input
            type="text"
            class="dj-popover-note"
            placeholder="Optional note (e.g. bass clashed on transition)…"
            value={note()}
            onInput={(event) => setNote(event.currentTarget.value)}
          />

          <div class="dj-popover-actions">
            <button type="button" class="dj-bad-btn" onClick={submitBad}>
              Save Snapshot
            </button>
            <button
              type="button"
              class="pill compact"
              onClick={() => void copyLatestReplay()}
            >
              Copy Replay
            </button>
            <button
              type="button"
              class="pill compact"
              onClick={() => void copyLatestJson()}
            >
              Copy JSON
            </button>
            <button type="button" class="pill compact" onClick={downloadJsonl}>
              Download .jsonl
            </button>
          </div>

          <Show when={toast()}>{(msg) => <p class="dj-toast">{msg()}</p>}</Show>
        </div>
      </Show>
    </header>
  )
}
