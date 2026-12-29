import { DRUM_NOTES } from '@heygrady/tone-midi'
import {
  selectWasmCore,
  WASM_SYNTH_BUNDLE_LABEL,
} from '@heygrady/tone-rack-wasm'
import { PROFILES } from '@heygrady/tone-rack/profiles'
import type { ChannelInsert, Rig } from '@heygrady/tone-session'
import type { JSX } from '@solidjs/web'
import { createMemo, For, Show } from 'solid-js'
import { formatDb, formatDuck, formatSend } from '../shared/format.js'
import './dawRack.css'
import type { DjEngineMode } from './TransportBar.js'

export interface DawRackProps {
  readonly rig: Rig
  readonly playing: boolean
  readonly engineMode: DjEngineMode
  readonly wasmStatus: 'idle' | 'loading' | 'ready' | 'unavailable'
  readonly activeParts: ReadonlySet<string>
  readonly activeNotes: Readonly<Record<string, ReadonlySet<number>>>
}

const PART_ORDER = ['drums', 'bass', 'chords', 'arp', 'lead'] as const
const KNOB_NAMES = ['tone', 'decay', 'color', 'space'] as const
const BLACK_CLASSES = new Set([1, 3, 6, 8, 10])
const NOTE_LABELS = [
  'C',
  'C#',
  'D',
  'D#',
  'E',
  'F',
  'F#',
  'G',
  'G#',
  'A',
  'A#',
  'B',
] as const

const DRUM_PADS: ReadonlyArray<{
  readonly id: string
  readonly label: string
  readonly notes: readonly number[]
}> = [
  { id: 'kick', label: 'Kick', notes: [DRUM_NOTES.kick] },
  { id: 'snare', label: 'Snare', notes: [DRUM_NOTES.snare] },
  { id: 'hat', label: 'Hat', notes: [DRUM_NOTES.hat, DRUM_NOTES.open] },
  { id: 'clap', label: 'Clap', notes: [DRUM_NOTES.clap] },
  {
    id: 'tom',
    label: 'Tom',
    notes: [DRUM_NOTES.tomhi, DRUM_NOTES.tommid, DRUM_NOTES.tomlo],
  },
  { id: 'crash', label: 'Crash', notes: [DRUM_NOTES.crash, DRUM_NOTES.ride] },
]

const MASTER_CHAIN = [
  'Instruments',
  'Channel Strips & Inserts',
  'Sidechain Ducker',
  'Reverb / Delay Returns',
  'Master Compressor',
  'Tape Warmth 14.5kHz',
  'Ceiling -1 dBFS',
  'Out',
] as const

function formatInsert(insert: ChannelInsert): string {
  switch (insert.type) {
    case 'highpass':
      return `HPF ${Math.round(insert.frequency)}Hz`
    case 'lowpass':
      return `LPF ${insert.frequency >= 1000 ? `${(insert.frequency / 1000).toFixed(1)}kHz` : `${Math.round(insert.frequency)}Hz`}`
    case 'chorus':
      return `Chorus ${Math.round(insert.wet * 100)}%`
    case 'distortion':
      return `Drive ${Math.round(insert.distortion * 100)}%`
    case 'overdrive':
      return `${insert.mode === 'muff' ? 'Muff' : 'TS'} ${Math.round(insert.drive * 100)}%`
    case 'phaser':
      return `Phaser ${Math.round(insert.wet * 100)}%`
    case 'rotary':
      return `Rotary ${insert.speed}`
    case 'autowah':
      return `AutoWah ${Math.round(insert.wet * 100)}%`
    case 'tremolo':
      return `Trem ${insert.frequency.toFixed(1)}Hz`
    case 'tapedelay':
      return `Tape ${insert.subdivision}`
  }
}

function describeEngine(
  profile: string,
  engineMode: DjEngineMode,
  wasmStatus: DawRackProps['wasmStatus']
): { readonly label: string; readonly kind: 'wasm' | 'bbd' | 'web' } {
  if (engineMode === 'wasm' && wasmStatus !== 'unavailable') {
    const core = selectWasmCore(profile)
    if (core !== undefined) {
      return { label: `WASM ${core}`, kind: 'wasm' }
    }
  }
  if (
    profile === 'warm-pad' ||
    profile === 'cinema-strings' ||
    profile === 'hybrid-strings'
  ) {
    return { label: 'Roland BBD', kind: 'bbd' }
  }
  return { label: 'Web Audio', kind: 'web' }
}

/** SVG rotary arc knob with glowing mint sweep and neon-pink pointer dot. */
function RotaryKnob(props: {
  readonly label: string
  readonly value: number
}): JSX.Element {
  const clamped = createMemo(() => Math.max(0, Math.min(1, props.value)))
  const startDeg = 135
  const sweepDeg = 270
  const r = 18
  const cx = 24
  const cy = 24

  const point = (deg: number) => {
    const rad = (deg * Math.PI) / 180
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) }
  }

  const arcPath = (frac: number) => {
    const s = point(startDeg)
    const endDeg = startDeg + sweepDeg * frac
    const e = point(endDeg)
    const large = sweepDeg * frac > 180 ? 1 : 0
    return `M ${s.x.toFixed(2)} ${s.y.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${e.x.toFixed(2)} ${e.y.toFixed(2)}`
  }

  const activePoint = createMemo(() => point(startDeg + sweepDeg * clamped()))

  return (
    <div class="daw-knob">
      <svg viewBox="0 0 48 48" class="daw-knob-svg" aria-hidden="true">
        <path d={arcPath(1)} class="daw-knob-track" />
        <Show when={clamped() > 0.005}>
          <path d={arcPath(clamped())} class="daw-knob-fill" />
        </Show>
        <circle cx={cx} cy={cy} r={11} class="daw-knob-cap" />
        <circle
          cx={activePoint().x}
          cy={activePoint().y}
          r={2.5}
          class="daw-knob-dot"
        />
      </svg>
      <span class="daw-knob-pct dj-mono">{Math.round(clamped() * 100)}</span>
      <span class="daw-knob-label">{props.label}</span>
    </div>
  )
}

/** Compact 2.5-octave live MIDI keyboard highlighting active notes in real time. */
function MiniKeyboard(props: {
  readonly low: number
  readonly high: number
  readonly activeNotes: ReadonlySet<number> | undefined
  readonly playing: boolean
}): JSX.Element {
  const keys = createMemo(() => {
    const items: Array<{ note: number; isBlack: boolean; label: string }> = []
    for (let note = props.low; note <= props.high; note++) {
      const pc = note % 12
      const oct = Math.floor(note / 12) - 1
      items.push({
        note,
        isBlack: BLACK_CLASSES.has(pc),
        label: `${NOTE_LABELS[pc] ?? ''}${oct}`,
      })
    }
    return items
  })

  const whiteKeys = createMemo(() => keys().filter((k) => !k.isBlack))

  const blackPositions = createMemo(() => {
    const whites = whiteKeys()
    const totalWhites = Math.max(1, whites.length)
    const out: Array<{ note: number; label: string; leftPct: number }> = []
    let whiteIdx = 0
    for (const key of keys()) {
      if (!key.isBlack) {
        whiteIdx += 1
      } else {
        out.push({
          note: key.note,
          label: key.label,
          leftPct: (whiteIdx / totalWhites) * 100,
        })
      }
    }
    return out
  })

  const isLit = (note: number) =>
    props.playing && (props.activeNotes?.has(note) ?? false)

  return (
    <div class="daw-kbd" aria-label="Live MIDI keyboard">
      <div class="daw-kbd-whites">
        <For each={whiteKeys()}>
          {(k) => (
            <div
              class={{ 'daw-key-white': true, lit: isLit(k.note) }}
              title={k.label}
            />
          )}
        </For>
      </div>
      <div class="daw-kbd-blacks">
        <For each={blackPositions()}>
          {(k) => (
            <div
              class={{ 'daw-key-black': true, lit: isLit(k.note) }}
              style={{ left: `${k.leftPct}%` }}
              title={k.label}
            />
          )}
        </For>
      </div>
    </div>
  )
}

/** Live 6-pad drum trigger matrix synced to drum MIDI notes. */
function DrumPads(props: {
  readonly activeNotes: ReadonlySet<number> | undefined
  readonly playing: boolean
}): JSX.Element {
  const isPadLit = (notes: readonly number[]) => {
    if (!props.playing || props.activeNotes === undefined) return false
    for (const n of notes) {
      if (props.activeNotes.has(n)) return true
    }
    return false
  }

  return (
    <div class="daw-pads" aria-label="Live drum pads">
      <For each={DRUM_PADS}>
        {(pad) => (
          <div class={{ 'daw-pad': true, lit: isPadLit(pad.notes) }}>
            <span class="daw-pad-dot" />
            <span class="daw-pad-label">{pad.label}</span>
          </div>
        )}
      </For>
    </div>
  )
}

function keyboardRangeForProfile(profile: string): {
  readonly low: number
  readonly high: number
} {
  const spec =
    profile in PROFILES ? PROFILES[profile as keyof typeof PROFILES] : undefined
  if (spec === undefined) return { low: 48, high: 79 }
  const low = Math.max(24, spec.range[0])
  const high = Math.min(96, Math.max(low + 24, spec.range[1]))
  return { low, high }
}

/**
 * Scrollable Modular DAW Rack showing every active synth/drum instrument
 * (including `rig.layers`), SVG rotary arc knobs, real-time MIDI keyboard /
 * drum pads, channel inserts, pan/send staging, and the master bus signal path.
 */
export function DawRack(props: DawRackProps): JSX.Element {
  const modules = createMemo(() => {
    const primary = PART_ORDER.flatMap((part) => {
      const spec = props.rig.parts[part]
      if (spec === undefined) return []
      return [{ id: part, role: part, label: part, spec }]
    })
    const layers = Object.entries(props.rig.layers ?? {}).map(
      ([name, layer]) => ({
        id: `layer:${name}`,
        role: layer.role,
        label: `${name} (${layer.role})`,
        spec: layer,
      })
    )
    return [...primary, ...layers]
  })

  return (
    <section class="daw-rack" aria-label="Modular DAW rack">
      <div class="daw-rack-header">
        <div>
          <h2 class="daw-rack-title">Modular DAW Rack</h2>
          <p class="daw-rack-sub">
            Live rotary parameters, MIDI keyboards, drum pads, inserts &amp;
            sends
          </p>
        </div>
        <span class="daw-rack-badge dj-mono">
          {props.engineMode === 'wasm'
            ? `WASM ${WASM_SYNTH_BUNDLE_LABEL} + Web Audio`
            : 'Web Audio'}
        </span>
      </div>

      <div class="daw-rack-grid">
        <For each={modules()}>
          {({ role, label, spec }) => {
            const isLit = () => props.playing && props.activeParts.has(role)
            const engine = createMemo(() =>
              describeEngine(spec.profile, props.engineMode, props.wasmStatus)
            )
            const kbdRange = createMemo(() =>
              keyboardRangeForProfile(spec.profile)
            )
            const panPct = createMemo(
              () =>
                ((Math.max(-1, Math.min(1, spec.channel.pan)) + 1) / 2) * 100
            )
            const inserts = createMemo(() => spec.channel.inserts ?? [])

            return (
              <article class={{ 'daw-panel': true, active: isLit() }}>
                <header class="daw-panel-head">
                  <div class="daw-panel-title-wrap">
                    <span class={{ 'daw-led': true, on: isLit() }} />
                    <h3 class="daw-panel-part">{label}</h3>
                    <span class="daw-panel-profile dj-mono">
                      {spec.profile}
                    </span>
                  </div>
                  <span
                    class={{
                      'daw-engine-badge': true,
                      'dj-mono': true,
                      wasm: engine().kind === 'wasm',
                      bbd: engine().kind === 'bbd',
                    }}
                  >
                    {engine().label}
                  </span>
                </header>

                <div class="daw-knobs-strip">
                  <div class="daw-knobs-line" aria-hidden="true" />
                  <For each={KNOB_NAMES}>
                    {(knob) => (
                      <RotaryKnob label={knob} value={spec.knobs[knob]} />
                    )}
                  </For>
                </div>

                <Show
                  when={role === 'drums'}
                  fallback={
                    <MiniKeyboard
                      low={kbdRange().low}
                      high={kbdRange().high}
                      activeNotes={props.activeNotes[role]}
                      playing={props.playing}
                    />
                  }
                >
                  <DrumPads
                    activeNotes={props.activeNotes[role]}
                    playing={props.playing}
                  />
                </Show>

                <footer class="daw-channel">
                  <div class="daw-channel-stats dj-mono">
                    <div class="daw-stat">
                      <span>Level</span>
                      <strong>{formatDb(spec.channel.level)}</strong>
                    </div>
                    <div class="daw-stat daw-pan-stat">
                      <span>Pan</span>
                      <div
                        class="daw-pan-bar"
                        title={`Pan ${spec.channel.pan.toFixed(2)}`}
                      >
                        <i class="daw-pan-center" />
                        <i
                          class="daw-pan-thumb"
                          style={{ left: `${panPct()}%` }}
                        />
                      </div>
                    </div>
                    <div class="daw-stat">
                      <span>Duck</span>
                      <strong>{formatDuck(spec.channel.duck)}</strong>
                    </div>
                    <div class="daw-stat">
                      <span>Rev</span>
                      <strong>{formatSend(spec.channel.sends.reverb)}</strong>
                    </div>
                    <div class="daw-stat">
                      <span>Dly</span>
                      <strong>{formatSend(spec.channel.sends.delay)}</strong>
                    </div>
                  </div>

                  <Show when={inserts().length > 0}>
                    <div class="daw-inserts">
                      <For each={inserts()}>
                        {(ins) => (
                          <span class="daw-pedal dj-mono">
                            {formatInsert(ins)}
                          </span>
                        )}
                      </For>
                    </div>
                  </Show>
                </footer>
              </article>
            )
          }}
        </For>
      </div>

      <footer class="daw-master-flow" aria-label="Master bus signal path">
        <div class="daw-master-head">
          <span class="daw-master-label">Master Bus Signal Path</span>
          <span class="daw-master-level dj-mono">
            {formatDb(props.rig.master.level)}
          </span>
        </div>
        <div class="daw-flow-chain">
          <For each={MASTER_CHAIN}>
            {(node, index) => (
              <>
                <span class="daw-flow-node dj-mono">{node}</span>
                <Show when={index() < MASTER_CHAIN.length - 1}>
                  <span class="daw-flow-arrow" aria-hidden="true">
                    →
                  </span>
                </Show>
              </>
            )}
          </For>
        </div>
      </footer>
    </section>
  )
}
