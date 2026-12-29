import {
  clampMidiNote,
  DRUM_NOTES,
  midiToNoteName,
  type Part,
} from '@heygrady/tone-midi'
import {
  selectWasmCore,
  WASM_SYNTH_BUNDLE_LABEL,
} from '@heygrady/tone-rack-wasm'
import { EFFECT_NOTES, isEffects, PROFILES } from '@heygrady/tone-rack/profiles'
import type {
  ChannelInsert,
  LayerTrack,
  MixSpotlight,
  Rig,
} from '@heygrady/tone-session'
import type { BarInspection } from '@heygrady/tone-song'
import type { JSX } from '@solidjs/web'
import { createMemo, For, Show } from 'solid-js'
import { formatDb, formatDuck, formatSend } from '../shared/format.js'
import './dawRack.css'
import type { DjSnapshot } from './djAdapter.js'
import {
  type HarmonicGuide,
  type PartGenerationState,
  type PatternRowView,
  resolvePartGeneration,
} from './partGeneration.js'
import { describePedal, orderInserts, sourceJackLabel } from './pedalboard.js'
import type { DjEngineMode } from './TransportBar.js'

export interface DawRackProps {
  readonly rig: Rig
  readonly playing: boolean
  readonly engineMode: DjEngineMode
  readonly wasmStatus: 'idle' | 'loading' | 'ready' | 'unavailable'
  readonly activeParts: ReadonlySet<string>
  readonly getPartNotes: (part: string) => ReadonlySet<number> | undefined
  readonly snapshot?: DjSnapshot | undefined
  readonly plan?: BarInspection | undefined
  readonly spotlight?: MixSpotlight | undefined
  readonly activeStep?: number | undefined
}

const PART_ORDER = [
  'drums',
  'bass',
  'chords',
  'arp',
  'lead',
  'effects',
] as const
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

const EFFECT_PADS: ReadonlyArray<{
  readonly id: string
  readonly label: string
  readonly note: number
}> = [
  { id: 'boom', label: 'Boom', note: EFFECT_NOTES.boom },
  { id: 'impact', label: 'Impact', note: EFFECT_NOTES.impact },
  { id: 'riser', label: 'Riser', note: EFFECT_NOTES.riser },
  { id: 'swell', label: 'Swell', note: EFFECT_NOTES.swell },
  { id: 'downlifter', label: 'Down', note: EFFECT_NOTES.downlifter },
]

const sameStrings = (a: readonly string[], b: readonly string[]): boolean =>
  a.length === b.length && a.every((item, i) => item === b[i])

const sameRange = (
  a: { readonly low: number; readonly high: number },
  b: { readonly low: number; readonly high: number }
): boolean => a.low === b.low && a.high === b.high

const sameInserts = (
  a: readonly ChannelInsert[],
  b: readonly ChannelInsert[]
): boolean =>
  a.length === b.length &&
  a.every((ins, i) => {
    const other = b[i]
    if (other === undefined || ins.type !== other.type) return false
    const da = describePedal(ins)
    const db = describePedal(other)
    return da.name === db.name && da.param === db.param
  })

function describeEngine(
  profile: string,
  engineMode: DjEngineMode,
  wasmStatus: DawRackProps['wasmStatus']
): { readonly label: string; readonly kind: 'wasm' | 'bbd' | 'fx' | 'web' } {
  if (
    isEffects(profile) ||
    profile === 'riser-fx' ||
    profile === 'disco-sweep' ||
    profile === 'prog-wash'
  ) {
    return { label: 'PROC FX', kind: 'fx' }
  }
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

/** 16-step pattern blueprint grid with fixed-height row slots; playhead is driven by a single parent `data-step` attribute. */
function PatternBlueprint(props: {
  readonly rows: readonly PatternRowView[]
  readonly isDrums: boolean
}): JSX.Element {
  return (
    <div
      class={{
        'daw-pattern-grid': true,
        'dj-mono': true,
        drums: props.isDrums,
      }}
      aria-label="Active 16-step pattern"
    >
      <For each={props.rows}>
        {(row) => (
          <div class="daw-pattern-row">
            <span class="daw-pattern-row-label">{row.label}</span>
            <div class="daw-pattern-steps">
              <For each={row.steps}>
                {(cell) => (
                  <span
                    data-s={cell.step}
                    class={{
                      'daw-step': true,
                      tall: cell.resolvedNote !== undefined,
                      beat: cell.step % 4 === 0,
                      hit: cell.kind === 'hit',
                      sustain: cell.kind === 'sustain',
                      slide: cell.kind === 'slide',
                      accent: cell.loud === 'accent',
                      soft: cell.loud === 'soft',
                      thinned: cell.thinned,
                    }}
                    title={
                      cell.thinned
                        ? `Step ${cell.step + 1}: thinned out by density gate (needs ${Math.round(cell.densityNeed * 100)}%)${cell.resolvedNote ? ` · would play ${cell.resolvedNote}` : ''}`
                        : cell.resolvedNote !== undefined
                          ? `Step ${cell.step + 1}: degree ${cell.token} → ${cell.resolvedNote} (MIDI ${cell.resolvedMidi})`
                          : `Step ${cell.step + 1} (Beat ${Math.floor(cell.step / 4) + 1}.${(cell.step % 4) + 1})`
                    }
                  >
                    <span class="daw-step-tok">{cell.token}</span>
                    <Show when={cell.resolvedNote !== undefined}>
                      <span class="daw-step-note">{cell.resolvedNote}</span>
                    </Show>
                  </span>
                )}
              </For>
            </div>
          </div>
        )}
      </For>
    </div>
  )
}

/** Per-instrument music generation & note-selection rigging inspector with fixed-height zero-CLS slots. */
function PartGenerationPanel(props: {
  readonly gen: PartGenerationState
  readonly activeNotes: ReadonlySet<number> | undefined
  readonly transpose: number
  readonly playing: boolean
}): JSX.Element {
  const soundingLabels = createMemo(() => {
    if (!props.playing || props.activeNotes === undefined) return []
    const out: string[] = []
    const sorted = [...props.activeNotes].toSorted((a, b) => a - b)
    for (const raw of sorted) {
      if (props.gen.role === 'drums') {
        const match = DRUM_PADS.find((pad) => pad.notes.includes(raw))
        if (match !== undefined && !out.includes(match.label)) {
          out.push(match.label)
        }
      } else if (props.gen.role === 'effects') {
        const match = EFFECT_PADS.find((pad) => pad.note === raw)
        if (match !== undefined && !out.includes(match.label)) {
          out.push(match.label)
        }
      } else {
        const shifted = clampMidiNote(raw + props.transpose)
        out.push(midiToNoteName(shifted))
      }
    }
    return out
  })

  const isDrums = () => props.gen.role === 'drums'

  return (
    <div
      class={{
        'daw-gen': true,
        drums: isDrums(),
        silent: props.gen.status !== 'active',
      }}
      aria-label={`Music generation state for ${props.gen.role}`}
    >
      <div class="daw-gen-top">
        <div class="daw-gen-pattern-wrap">
          <span
            class={{
              'daw-gen-pattern': true,
              'dj-mono': true,
              active: props.gen.status === 'active',
              fill: props.gen.fillActiveNow || props.gen.preDropRollActive,
            }}
            title={
              props.gen.patternName !== undefined
                ? `Active pattern: ${props.gen.patternName}`
                : props.gen.statusLabel
            }
          >
            {props.gen.preDropRollActive
              ? 'pre-drop-roll'
              : props.gen.fillActiveNow && props.gen.fillName !== undefined
                ? `fill: ${props.gen.fillName}`
                : (props.gen.patternName ?? props.gen.statusLabel)}
          </span>

          <Show when={props.gen.patternMode !== undefined}>
            <span
              class="daw-gen-chip mode dj-mono"
              title={
                props.gen.patternMode === 'key'
                  ? 'Pattern degrees map to steps of the active musical scale'
                  : 'Pattern degrees (1,3,5,7,8) map to tones of the active chord'
              }
            >
              in:{props.gen.patternMode}
            </span>
          </Show>

          <Show when={props.gen.chordLabel !== undefined}>
            <span
              class="daw-gen-chip chord dj-mono"
              title={`Active chord in ${props.gen.harmonicGuide.keyLabel}`}
            >
              {props.gen.chordLabel}
              <Show when={props.gen.chordEnrichment !== undefined}>
                <em class="daw-gen-enrich">{props.gen.chordEnrichment}</em>
              </Show>
            </span>
          </Show>

          <Show
            when={
              isDrums() &&
              props.gen.fillName !== undefined &&
              !props.gen.fillActiveNow
            }
          >
            <span
              class="daw-gen-chip fill-armed dj-mono"
              title={`Phrase-ending fill armed for bar ${props.gen.phraseBars}/${props.gen.phraseBars}`}
            >
              fill:{props.gen.fillName}
              <Show when={props.gen.fillLands !== undefined}>
                {`→${props.gen.fillLands}`}
              </Show>
            </span>
          </Show>
        </div>

        <div class="daw-gen-pos dj-mono">
          <Show when={props.gen.patternBarCount > 0}>
            <span title="Current bar inside repeating pattern">
              pat {props.gen.patternBarIndex + 1}/{props.gen.patternBarCount}
            </span>
          </Show>
          <span title="Current bar inside phrase">
            phr {props.gen.barInPhrase + 1}/{props.gen.phraseBars}
          </span>
          <span
            title={`Section "${props.gen.sectionName}" (${props.gen.sectionRole}) · layer window ${props.gen.windowLabel}`}
          >
            {props.gen.sectionRole} {props.gen.barInSection + 1}/
            {props.gen.sectionBars}
          </span>
        </div>
      </div>

      <p
        class={{
          'daw-gen-note': true,
          empty: props.gen.patternNote === undefined,
        }}
        title={props.gen.patternNote ?? ''}
      >
        {props.gen.patternNote ??
          (props.gen.status === 'active'
            ? `${props.gen.sectionName} · ${props.gen.windowLabel}`
            : props.gen.statusLabel)}
      </p>

      <div
        class={{
          'daw-gen-pool-row': true,
          'daw-gen-prog': props.gen.progression !== undefined,
          'dj-mono': true,
        }}
        aria-label={
          props.gen.progression !== undefined
            ? 'Active section chord progression and pattern pool'
            : 'Section pattern pool choices'
        }
      >
        <Show
          when={props.gen.progression !== undefined}
          fallback={
            <>
              <span class="daw-gen-row-tag">POOL</span>
              <div
                class="daw-gen-pool-chips"
                title={
                  props.gen.patternPool.length > 0
                    ? `Section pattern pool (${props.gen.patternPool.length}): ${props.gen.patternPool.join(', ')}`
                    : 'No patterns assigned in this section'
                }
              >
                <Show
                  when={props.gen.patternPool.length > 0}
                  fallback={
                    <span class="daw-gen-pool-chip">none in section</span>
                  }
                >
                  <For each={props.gen.patternPool}>
                    {(name) => (
                      <span
                        class={{
                          'daw-gen-pool-chip': true,
                          picked: name === props.gen.patternName,
                        }}
                        title={
                          name === props.gen.patternName
                            ? 'Selected by phrase planner for this phrase'
                            : `Candidate pattern in section "${props.gen.sectionName}" pool`
                        }
                      >
                        {name}
                      </span>
                    )}
                  </For>
                </Show>
              </div>
              <span
                class="daw-gen-pool-count"
                title={
                  props.gen.patternPool.length > 0
                    ? `All ${props.gen.patternPool.length} candidate patterns: ${props.gen.patternPool.join(', ')}`
                    : 'Resting in section'
                }
              >
                {props.gen.patternPool.length > 0
                  ? `${props.gen.patternPool.length} pats`
                  : '0 pats'}
              </span>
            </>
          }
        >
          <span class="daw-gen-row-tag">PROG</span>
          <div class="daw-gen-prog-bars">
            <For each={props.gen.progression}>
              {(bar) => (
                <span
                  class={{
                    'daw-gen-prog-bar': true,
                    active: bar.active,
                  }}
                >
                  {bar.label}
                </span>
              )}
            </For>
          </div>
          <Show when={props.gen.patternPool.length > 1}>
            <span
              class="daw-gen-pool-count"
              title={`Pattern pool: ${props.gen.patternPool.join(', ')}`}
            >
              {props.gen.patternPool.length} pats
            </span>
          </Show>
        </Show>
      </div>

      <div
        class="daw-gen-rigging dj-mono"
        aria-label="Note selection rigging pipeline"
      >
        <For each={props.gen.riggingSteps}>
          {(step) => (
            <div
              class={{
                'daw-rig-cell': true,
                mint: step.tone === 'mint',
                pink: step.tone === 'pink',
                amber: step.tone === 'amber',
                violet: step.tone === 'violet',
              }}
              title={step.title}
            >
              <span class="daw-rig-stage">{step.stage}</span>
              <strong class="daw-rig-val">{step.value}</strong>
            </div>
          )}
        </For>
      </div>

      <Show
        when={props.gen.stepRows.length > 0}
        fallback={
          <div
            class={{ 'daw-gen-empty': true, 'dj-mono': true, drums: isDrums() }}
          >
            {props.gen.status === 'waiting'
              ? `Queued (${props.gen.windowLabel}) · ${props.gen.statusLabel}`
              : props.gen.status === 'done'
                ? `Completed (${props.gen.windowLabel})`
                : `Resting in ${props.gen.sectionName}`}
          </div>
        }
      >
        <PatternBlueprint rows={props.gen.stepRows} isDrums={isDrums()} />
      </Show>

      <div class="daw-gen-pitch-row dj-mono">
        <div
          class="daw-gen-deg-map"
          title="How pattern degrees resolve into concrete keyboard pitches for the active chord/key"
        >
          <Show
            when={props.gen.degreeMap.length > 0}
            fallback={
              <Show
                when={
                  props.gen.role === 'chords' &&
                  props.gen.harmonicGuide.chordToneNames.length > 0
                }
                fallback={
                  <span class="daw-gen-moods-inline">
                    {props.gen.role === 'drums'
                      ? `${props.gen.notesKept}/${props.gen.notesTotal} hits active`
                      : props.gen.status === 'active'
                        ? props.gen.harmonicGuide.keyLabel
                        : props.gen.statusLabel}
                  </span>
                }
              >
                <span class="daw-gen-row-tag">TONES</span>
                <For each={props.gen.harmonicGuide.chordToneNames}>
                  {(tone) => (
                    <span class="daw-deg-pill">
                      <strong>{tone}</strong>
                    </span>
                  )}
                </For>
              </Show>
            }
          >
            <span class="daw-gen-row-tag">MAP</span>
            <For each={props.gen.degreeMap}>
              {(entry) => (
                <span class="daw-deg-pill">
                  {entry.degree}→<strong>{entry.note}</strong>
                </span>
              )}
            </For>
          </Show>
        </div>

        <div
          class={{
            'daw-gen-sounding': true,
            idle: soundingLabels().length === 0,
          }}
          aria-label="Currently sounding notes"
        >
          <span>NOW</span>
          <strong>
            {soundingLabels().length > 0 ? soundingLabels().join(' · ') : '—'}
          </strong>
        </div>
      </div>

      <div class="daw-gen-meta">
        <div class="daw-gen-moods dj-mono">
          <span
            title={
              props.gen.role === 'lead'
                ? 'Lead ignores density thinning so melodies stay intact'
                : 'Section density threshold controlling which pattern notes survive thinning'
            }
          >
            dens{' '}
            <strong>
              {props.gen.role === 'lead'
                ? 'full'
                : `${Math.round(props.gen.composerMoods.density * 100)}%`}
            </strong>
          </span>
          <span title="Section energy scaling composed note velocity">
            enrg{' '}
            <strong>{Math.round(props.gen.composerMoods.energy * 100)}%</strong>
          </span>
          <Show when={props.gen.role === 'chords'}>
            <span title="Harmonic tension: >=50% adds 7ths, >=75% adds 9ths">
              tens{' '}
              <strong>
                {Math.round(props.gen.composerMoods.tension * 100)}%
              </strong>
            </span>
          </Show>
          <span title="Section variation probability for repeat turn-arounds">
            var{' '}
            <strong>
              {Math.round(props.gen.composerMoods.variation * 100)}%
            </strong>
          </span>
          <Show when={props.gen.composerRange}>
            {(range) => (
              <span title="Composer pitch range constraint for this instrument">
                rng <strong>{range().label}</strong>
              </span>
            )}
          </Show>
        </div>

        <div class="daw-gen-directives">
          <Show
            when={props.gen.directives.length > 0}
            fallback={<span class="daw-gen-dir-idle dj-mono">—</span>}
          >
            <For each={props.gen.directives}>
              {(dir) => (
                <span
                  class={`daw-gen-dir dj-mono ${dir.tone}`}
                  title={dir.title}
                >
                  {dir.label}
                </span>
              )}
            </For>
          </Show>
        </div>
      </div>
    </div>
  )
}

/** Compact live MIDI keyboard highlighting active notes, scale/chord guides, and composer range. */
function MiniKeyboard(props: {
  readonly low: number
  readonly high: number
  readonly activeNotes: ReadonlySet<number> | undefined
  readonly transpose?: number | undefined
  readonly composerRange?:
    | { readonly low: number; readonly high: number }
    | undefined
  readonly harmonicGuide?: HarmonicGuide | undefined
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

  const isLit = (note: number) => {
    if (!props.playing || props.activeNotes === undefined) return false
    const shift = props.transpose ?? 0
    return props.activeNotes.has(note - shift)
  }

  const inComposerRange = (note: number) => {
    const range = props.composerRange
    if (range === undefined) return false
    return note >= range.low && note <= range.high
  }

  const isChordTone = (note: number) =>
    props.harmonicGuide?.chordPcs.has(note % 12) ?? false

  const isChordRoot = (note: number) =>
    props.harmonicGuide?.chordRootPc === note % 12

  const isScaleTone = (note: number) =>
    props.harmonicGuide?.scalePcs.has(note % 12) ?? false

  return (
    <div class="daw-kbd" aria-label="Live MIDI keyboard">
      <div class="daw-kbd-whites">
        <For each={whiteKeys()}>
          {(k) => (
            <div
              class={{
                'daw-key-white': true,
                lit: isLit(k.note),
                'in-range': inComposerRange(k.note),
                'in-scale': isScaleTone(k.note),
                'in-chord': isChordTone(k.note),
                'chord-root': isChordRoot(k.note),
              }}
              title={k.label}
            >
              <Show when={k.note % 12 === 0}>
                <span class="daw-key-oct dj-mono">{k.label}</span>
              </Show>
              <Show when={isChordTone(k.note) || isScaleTone(k.note)}>
                <span class="daw-key-guide" aria-hidden="true" />
              </Show>
            </div>
          )}
        </For>
      </div>
      <div class="daw-kbd-blacks">
        <For each={blackPositions()}>
          {(k) => (
            <div
              class={{
                'daw-key-black': true,
                lit: isLit(k.note),
                'in-range': inComposerRange(k.note),
                'in-scale': isScaleTone(k.note),
                'in-chord': isChordTone(k.note),
                'chord-root': isChordRoot(k.note),
              }}
              style={{ left: `${k.leftPct}%` }}
              title={k.label}
            >
              <Show when={isChordTone(k.note) || isScaleTone(k.note)}>
                <span class="daw-key-guide" aria-hidden="true" />
              </Show>
            </div>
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

/** Live 5-pad procedural transition FX matrix synced to `EFFECT_NOTES`. */
function EffectPads(props: {
  readonly activeNotes: ReadonlySet<number> | undefined
  readonly playing: boolean
}): JSX.Element {
  const isPadLit = (note: number) =>
    props.playing &&
    props.activeNotes !== undefined &&
    props.activeNotes.has(note)

  return (
    <div class="daw-pads effects" aria-label="Live procedural FX pads">
      <For each={EFFECT_PADS}>
        {(pad) => (
          <div
            class={{ 'daw-pad': true, lit: isPadLit(pad.note) }}
            title={`${pad.label} (MIDI ${pad.note})`}
          >
            <span class="daw-pad-dot" />
            <span class="daw-pad-label">{pad.label}</span>
          </div>
        )}
      </For>
    </div>
  )
}

function keyboardRangeForProfile(
  profile: string,
  transpose = 0
): {
  readonly low: number
  readonly high: number
} {
  const spec =
    profile in PROFILES ? PROFILES[profile as keyof typeof PROFILES] : undefined
  if (spec === undefined) return { low: 48, high: 79 }
  const low = Math.max(24, Math.min(84, spec.range[0] + transpose))
  const high = Math.min(108, Math.max(low + 24, spec.range[1] + transpose))
  return { low, high }
}

interface ModuleSpec {
  readonly role: Part
  readonly label: string
  readonly transpose: number
  readonly spec: NonNullable<Rig['parts'][keyof Rig['parts']]> | LayerTrack
}

function lookupModule(rig: Rig, id: string): ModuleSpec | undefined {
  if (id.startsWith('layer:')) {
    const name = id.slice('layer:'.length)
    const layer = rig.layers?.[name]
    if (layer === undefined) return undefined
    return {
      role: layer.role,
      label: `${name} (${layer.role})`,
      transpose: layer.transpose ?? 0,
      spec: layer,
    }
  }
  const part = id as (typeof PART_ORDER)[number]
  const spec = rig.parts[part]
  if (spec === undefined) return undefined
  return { role: part, label: part, transpose: 0, spec }
}

/** Single modular instrument panel keyed stably by module ID across MixEngineer ticks. */
function InstrumentPanel(props: {
  readonly moduleId: string
  readonly rig: Rig
  readonly playing: boolean
  readonly engineMode: DjEngineMode
  readonly wasmStatus: DawRackProps['wasmStatus']
  readonly activeParts: ReadonlySet<string>
  readonly getPartNotes: (part: string) => ReadonlySet<number> | undefined
  readonly snapshot?: DjSnapshot | undefined
  readonly plan?: BarInspection | undefined
  readonly spotlight?: MixSpotlight | undefined
}): JSX.Element {
  const mod = createMemo(() => lookupModule(props.rig, props.moduleId))
  const hasMod = createMemo(() => mod() !== undefined)
  // Memoize structural primitives so MixEngineer's per-beat knob/level
  // updates never tear down MiniKeyboard keys or recompute generation state.
  const role = createMemo(() => mod()?.role ?? 'bass')
  const label = createMemo(() => mod()?.label ?? '')
  const profile = createMemo(() => mod()?.spec.profile ?? '')
  const transpose = createMemo(() => mod()?.transpose ?? 0)
  const isLit = createMemo(() => props.playing && props.activeParts.has(role()))
  const partNotes = createMemo(() => props.getPartNotes(role()))
  const engine = createMemo(() =>
    describeEngine(profile(), props.engineMode, props.wasmStatus)
  )
  const kbdRange = createMemo(
    () => keyboardRangeForProfile(profile(), transpose()),
    { equals: sameRange }
  )
  const panPct = createMemo(
    () =>
      ((Math.max(-1, Math.min(1, mod()?.spec.channel.pan ?? 0)) + 1) / 2) * 100
  )
  const inserts = createMemo(
    () => orderInserts(mod()?.spec.channel.inserts ?? []),
    { equals: sameInserts }
  )
  const generation = createMemo<PartGenerationState | undefined>(() => {
    const snap = props.snapshot
    if (snap === undefined) return undefined
    return resolvePartGeneration({
      role: role(),
      transpose: transpose(),
      snapshot: snap,
      plan: props.plan,
      spotlight: props.spotlight,
    })
  })

  return (
    <Show when={hasMod()}>
      <article class={{ 'daw-panel': true, drums: role() === 'drums' }}>
        <header class="daw-panel-head">
          <div class="daw-panel-title-wrap">
            <span class={{ 'daw-led': true, on: isLit() }} />
            <h3 class="daw-panel-part">{label()}</h3>
            <span class="daw-panel-profile dj-mono">{profile()}</span>
          </div>
          <span
            class={{
              'daw-engine-badge': true,
              'dj-mono': true,
              wasm: engine().kind === 'wasm',
              bbd: engine().kind === 'bbd',
              fx: engine().kind === 'fx',
            }}
          >
            {engine().label}
          </span>
        </header>

        <div class="daw-knobs-strip">
          <div class="daw-knobs-line" aria-hidden="true" />
          <For each={KNOB_NAMES}>
            {(knob) => (
              <RotaryKnob label={knob} value={mod()?.spec.knobs[knob] ?? 0} />
            )}
          </For>
        </div>

        <Show when={generation()}>
          {(gen) => (
            <PartGenerationPanel
              gen={gen()}
              activeNotes={partNotes()}
              transpose={transpose()}
              playing={props.playing}
            />
          )}
        </Show>

        <Show
          when={role() === 'drums'}
          fallback={
            <Show
              when={role() === 'effects'}
              fallback={
                <MiniKeyboard
                  low={kbdRange().low}
                  high={kbdRange().high}
                  activeNotes={partNotes()}
                  transpose={transpose()}
                  composerRange={generation()?.composerRange}
                  harmonicGuide={generation()?.harmonicGuide}
                  playing={props.playing}
                />
              }
            >
              <EffectPads activeNotes={partNotes()} playing={props.playing} />
            </Show>
          }
        >
          <DrumPads activeNotes={partNotes()} playing={props.playing} />
        </Show>

        <footer class="daw-channel">
          <div class="daw-channel-stats dj-mono">
            <div class="daw-stat">
              <span>Level</span>
              <strong>
                {formatDb(mod()?.spec.channel.level ?? -Infinity)}
              </strong>
            </div>
            <div class="daw-stat daw-pan-stat">
              <span>Pan</span>
              <div
                class="daw-pan-bar"
                title={`Pan ${(mod()?.spec.channel.pan ?? 0).toFixed(2)}`}
              >
                <i class="daw-pan-center" />
                <i class="daw-pan-thumb" style={{ left: `${panPct()}%` }} />
              </div>
            </div>
            <div class="daw-stat">
              <span>Duck</span>
              <strong>{formatDuck(mod()?.spec.channel.duck ?? 0)}</strong>
            </div>
            <div class="daw-stat">
              <span>Rev</span>
              <strong>{formatSend(mod()?.spec.channel.sends.reverb)}</strong>
            </div>
            <div class="daw-stat">
              <span>Dly</span>
              <strong>{formatSend(mod()?.spec.channel.sends.delay)}</strong>
            </div>
          </div>

          <div
            class="daw-pedalboard dj-mono"
            aria-label="Signal-order pedalboard"
          >
            <Show
              when={inserts().length > 0}
              fallback={
                <div class="daw-pedalboard-bypass">
                  <span class="daw-jack">{sourceJackLabel(role())}</span>
                  <span class="daw-bypass-line" aria-hidden="true" />
                  <span class="daw-pedal-empty">Direct to Console</span>
                  <span class="daw-bypass-line" aria-hidden="true" />
                  <span class="daw-jack desk">DESK</span>
                </div>
              }
            >
              <span class="daw-jack">{sourceJackLabel(role())}</span>
              <For each={inserts()}>
                {(ins) => {
                  const pedal = describePedal(ins)
                  return (
                    <>
                      <span class="daw-patch-arrow" aria-hidden="true">
                        →
                      </span>
                      <span
                        class="daw-stomp"
                        style={{ '--stomp-color': pedal.color }}
                        title={pedal.title}
                      >
                        <span class="daw-stomp-led" aria-hidden="true" />
                        <span class="daw-stomp-name">{pedal.name}</span>
                        <span class="daw-stomp-param">{pedal.param}</span>
                      </span>
                    </>
                  )
                }}
              </For>
              <span class="daw-patch-arrow" aria-hidden="true">
                →
              </span>
              <span class="daw-jack desk">DESK</span>
            </Show>
          </div>
        </footer>
      </article>
    </Show>
  )
}

/**
 * Scrollable Modular DAW Rack showing every active synth/drum instrument
 * (including `rig.layers`), SVG rotary arc knobs, per-instrument music
 * generation pattern & composer state, real-time MIDI keyboard / drum pads,
 * channel inserts, pan/send staging, and the master bus signal path.
 */
export function DawRack(props: DawRackProps): JSX.Element {
  const moduleIds = createMemo<readonly string[]>(
    () => {
      const primary = PART_ORDER.filter(
        (part) => props.rig.parts[part] !== undefined
      )
      const layers = Object.keys(props.rig.layers ?? {}).map(
        (name) => `layer:${name}`
      )
      return [...primary, ...layers]
    },
    { equals: sameStrings }
  )

  const masterChain = createMemo<
    ReadonlyArray<{ readonly label: string; readonly highlight?: boolean }>
  >(
    () => {
      const profile = props.rig.masterProfile
      const hasPlate = props.rig.returns.plate !== undefined
      const returnsLabel = hasPlate
        ? 'Reverb / Plate / Delay Returns'
        : 'Reverb / Delay Returns'
      const comp = profile?.compressor
      const compLabel =
        comp === null
          ? undefined
          : comp === undefined
            ? 'Master Compressor'
            : `Master Comp ${comp.ratio.toFixed(1)}:1`
      const warmthHz = profile?.warmthLowpassHz
      const warmthLabel =
        warmthHz === null
          ? 'Tape Warmth Open'
          : `Tape Warmth ${((warmthHz ?? 14_500) / 1000).toFixed(1)}kHz`
      const ceilingDb = profile?.ceilingDb ?? -1
      const nodes: Array<{
        readonly label: string
        readonly highlight?: boolean
      }> = [
        { label: 'Instruments' },
        { label: 'Channel Strips & Inserts' },
        { label: 'Sidechain Ducker' },
        { label: returnsLabel },
      ]
      if (compLabel !== undefined) {
        nodes.push({ label: compLabel })
      }
      nodes.push({ label: warmthLabel })
      nodes.push({ label: `Ceiling ${ceilingDb} dBFS` })
      if (props.snapshot?.inTransitionZone) {
        nodes.push({ label: 'Deck Isolator', highlight: true })
      }
      nodes.push({ label: 'Out' })
      return nodes
    },
    {
      equals: (a, b) =>
        a.length === b.length &&
        a.every(
          (node, i) =>
            node.label === b[i]?.label && node.highlight === b[i]?.highlight
        ),
    }
  )

  return (
    <section
      class="daw-rack"
      data-step={props.playing ? (props.activeStep ?? -1) : -1}
      aria-label="Modular DAW rack"
    >
      <div class="daw-rack-header">
        <div>
          <h2 class="daw-rack-title">Modular DAW Rack</h2>
          <p class="daw-rack-sub">
            Live rotary parameters, active pattern &amp; generation state, MIDI
            keyboards, drum pads, inserts &amp; sends
          </p>
        </div>
        <span class="daw-rack-badge dj-mono">
          {props.engineMode === 'wasm'
            ? `WASM ${WASM_SYNTH_BUNDLE_LABEL} + Web Audio`
            : 'Web Audio'}
        </span>
      </div>

      <div class="daw-rack-grid">
        <For each={moduleIds()}>
          {(id) => (
            <InstrumentPanel
              moduleId={id}
              rig={props.rig}
              playing={props.playing}
              engineMode={props.engineMode}
              wasmStatus={props.wasmStatus}
              activeParts={props.activeParts}
              getPartNotes={props.getPartNotes}
              snapshot={props.snapshot}
              plan={props.plan}
              spotlight={props.spotlight}
            />
          )}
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
          <For each={masterChain()}>
            {(node, index) => (
              <>
                <span
                  class={{
                    'daw-flow-node': true,
                    'dj-mono': true,
                    highlight: node.highlight === true,
                  }}
                >
                  {node.label}
                </span>
                <Show when={index() < masterChain().length - 1}>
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
