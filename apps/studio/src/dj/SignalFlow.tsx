import type { Rig, SoundMoods } from '@heygrady/tone-session'
import type { BarInspection } from '@heygrady/tone-song'
import type { JSX } from '@solidjs/web'
import { createMemo, For } from 'solid-js'
import { type DjSnapshot, TRANSITION_LABELS } from './djAdapter.js'

export interface SignalFlowProps {
  readonly snapshot: DjSnapshot
  readonly rig: Rig
  readonly moods: SoundMoods
  readonly playing: boolean
  readonly activeParts: ReadonlySet<string>
  readonly plan?: BarInspection | undefined
}

const PART_ORDER = ['drums', 'bass', 'chords', 'arp', 'lead'] as const
const PATTERN_PARTS = [
  'drums',
  'bass',
  'chords',
  'arp',
  'lead',
  'fill',
] as const

const formatDb = (db: number): string =>
  !Number.isFinite(db)
    ? 'off'
    : db > 0
      ? `+${db.toFixed(1)} dB`
      : `${db.toFixed(1)} dB`

const formatSend = (db: number | undefined): string =>
  db === undefined || !Number.isFinite(db) ? 'off' : `${db.toFixed(1)} dB`

const formatDuck = (db: number): string =>
  !Number.isFinite(db) || db <= 0 ? 'off' : `-${db.toFixed(0)} dB`

export function SignalFlow(props: SignalFlowProps): JSX.Element {
  const currentSection = createMemo(() => {
    const bar = props.snapshot.barInTrack
    let cursor = 0
    for (const span of props.snapshot.current.sections) {
      if (bar >= cursor && bar < cursor + span.bars) return span
      cursor += span.bars
    }
    return props.snapshot.current.sections[0]
  })

  const partModules = createMemo(() =>
    PART_ORDER.map((part) => {
      const spec = props.rig.parts[part]
      if (spec === undefined) return undefined
      return {
        id: part,
        label: part,
        profile: spec.profile,
        isLayer: false,
        knobs: spec.knobs,
        channel: spec.channel,
      }
    }).filter((item) => item !== undefined)
  )

  const layerModules = createMemo(() =>
    Object.entries(props.rig.layers ?? {}).map(([name, layer]) => ({
      id: `layer:${name}`,
      label: name,
      profile: `${layer.profile} (${layer.role})`,
      isLayer: true,
      knobs: layer.knobs,
      channel: layer.channel,
    }))
  )

  const sweepPhasePct = createMemo(
    () => ((props.snapshot.barInTrack % 8) / 8) * 100
  )

  const formatBpmDelta = (delta: number): string => {
    if (delta === 0) return '±0 BPM'
    return delta > 0 ? `+${delta} BPM` : `${delta} BPM`
  }

  return (
    <section class="dj-patchbay-wrap" aria-label="Live signal flow patchbay">
      <svg
        class="dj-cables"
        viewBox="0 0 1200 620"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M 380 140 C 425 140, 415 170, 455 170"
          fill="none"
          stroke="#46f2d2"
          stroke-width="2"
        />
        <path
          d="M 380 260 C 425 260, 415 280, 455 280"
          fill="none"
          stroke="#a855f7"
          stroke-width="2"
        />
        <path
          d="M 380 400 C 425 400, 415 390, 455 390"
          fill="none"
          stroke="#46f2d2"
          stroke-width="1.5"
          stroke-dasharray="5 4"
        />
        <path
          d="M 760 170 C 805 170, 795 200, 840 200"
          fill="none"
          stroke="#46f2d2"
          stroke-width="2"
        />
        <path
          d="M 760 280 C 805 280, 795 310, 840 310"
          fill="none"
          stroke="#c084fc"
          stroke-width="2"
        />
        <path
          d="M 760 400 C 805 400, 795 450, 840 450"
          fill="none"
          stroke="#ff2f92"
          stroke-width="2"
        />
      </svg>

      <div class="dj-patchbay">
        {/* Column 1 — DJ & Composition (tone-song) */}
        <section class="dj-col">
          <div class="dj-col-header">
            <h2>DJ &amp; Composition</h2>
            <span class="dj-col-tag dj-mono">tone-song</span>
          </div>

          <div class="dj-arc" aria-label="Journey arc">
            <For each={props.snapshot.station.arc}>
              {(stage, index) => (
                <div
                  class={{
                    'dj-arc-step': true,
                    active: props.snapshot.current.arcStageIndex === index(),
                  }}
                >
                  <span>{stage.label}</span>
                  <span class="dj-arc-bpm dj-mono">{stage.targetBpm} BPM</span>
                </div>
              )}
            </For>
          </div>

          <article class="dj-deck-card active">
            <div class="dj-deck-label">
              <span>Deck A · Now Playing</span>
              <span class="dj-badge cyan">{props.snapshot.current.rigId}</span>
            </div>
            <div class="dj-deck-title">
              Track #{props.snapshot.current.index} ·{' '}
              {props.snapshot.current.sheet.name}
            </div>
            <div class="dj-deck-sub dj-mono">
              {props.snapshot.current.style} · {props.snapshot.current.form} ·{' '}
              {props.snapshot.current.key} · {props.snapshot.current.tempo} BPM
            </div>
          </article>

          <article class="dj-deck-card next">
            <div class="dj-deck-label">
              <span>Deck B · Up Next</span>
              <span class="dj-badge amber">
                {TRANSITION_LABELS[props.snapshot.next.transitionStyle]}
              </span>
            </div>
            <div class="dj-deck-title">
              Track #{props.snapshot.next.index} ·{' '}
              {props.snapshot.next.sheet.name}
            </div>
            <div class="dj-deck-sub dj-mono">
              {props.snapshot.next.style} · {props.snapshot.next.key} ·{' '}
              {props.snapshot.next.tempo} BPM (
              {formatBpmDelta(props.snapshot.next.bpmDelta)})
            </div>
            <div class="pill-row wrap">
              <span class="dj-badge violet">
                {props.snapshot.next.keyRelation}
              </span>
              <span class="dj-badge cyan">
                Rig: {props.snapshot.next.rigId}
              </span>
              <span class="dj-badge pink">
                In {props.snapshot.barsToTransition}b
              </span>
            </div>
          </article>

          <div>
            <div class="dj-col-header">
              <h2>Live Pattern Matrix</h2>
              <span class="dj-col-tag dj-mono">
                {props.plan?.section ?? currentSection()?.name ?? 'intro'} ·{' '}
                {props.plan?.chord ??
                  props.plan?.sectionRole ??
                  currentSection()?.role ??
                  'section'}
              </span>
            </div>
            <div class="dj-pattern-matrix">
              <For each={PATTERN_PARTS}>
                {(part) => (
                  <div class="dj-pattern-cell">
                    <span class="dj-pattern-part">{part}</span>
                    <span class="dj-pattern-name dj-mono">
                      {props.plan?.patterns[part] ??
                        props.snapshot.current.activePatterns[part] ??
                        '—'}
                    </span>
                  </div>
                )}
              </For>
            </div>
          </div>
        </section>

        {/* Column 2 — PatchBay & Instruments (tone-sequencer -> tone-rack) */}
        <section class="dj-col">
          <div class="dj-col-header">
            <h2>PatchBay &amp; Instruments</h2>
            <span class="dj-col-tag dj-mono">tone-sequencer → tone-rack</span>
          </div>

          <div class="dj-module-list">
            <For each={[...partModules(), ...layerModules()]}>
              {(mod) => {
                const isLit = () =>
                  props.playing &&
                  (props.activeParts.has(mod.id) ||
                    props.activeParts.has(mod.label))
                return (
                  <article class={{ 'dj-module': true, layer: mod.isLayer }}>
                    <div class="dj-module-top">
                      <span class="dj-module-title">
                        <span class={{ 'dj-led': true, on: isLit() }} />
                        {mod.label}
                      </span>
                      <span
                        class={{
                          'dj-profile': true,
                          'dj-mono': true,
                          dna: mod.label === 'bass',
                        }}
                      >
                        {mod.profile}
                      </span>
                    </div>

                    <div class="dj-knobs">
                      <For each={['tone', 'decay', 'color', 'space'] as const}>
                        {(knob) => (
                          <div class="dj-knob">
                            <span>{knob}</span>
                            <div class="dj-knob-bar">
                              <i
                                style={{
                                  width: `${Math.round(mod.knobs[knob] * 100)}%`,
                                }}
                              />
                            </div>
                          </div>
                        )}
                      </For>
                    </div>
                  </article>
                )
              }}
            </For>
          </div>
        </section>

        {/* Column 3 — Studio Console & Mix Engineer (tone-mixer -> tone-session) */}
        <section class="dj-col">
          <div class="dj-col-header">
            <h2>Studio Console &amp; Mix</h2>
            <span class="dj-col-tag dj-mono">tone-mixer → tone-session</span>
          </div>

          <div class="dj-strip-list">
            <For each={partModules()}>
              {(mod) => (
                <div class="dj-strip">
                  <div class="dj-strip-top">
                    <span class="dj-strip-name">{mod.label}</span>
                    <span class="dj-strip-db dj-mono">
                      {formatDb(mod.channel.level)}
                    </span>
                  </div>
                  <div class="dj-strip-meta dj-mono">
                    <span>Pan {mod.channel.pan.toFixed(2)}</span>
                    <span>Duck {formatDuck(mod.channel.duck)}</span>
                    <span>Rev {formatSend(mod.channel.sends.reverb)}</span>
                    <span>Dly {formatSend(mod.channel.sends.delay)}</span>
                  </div>
                </div>
              )}
            </For>
          </div>

          <div class="dj-mood-card">
            <div class="dj-deck-label">
              <span>MixEngineer Moods</span>
              <span class="dj-mono">
                8-bar sweep {Math.round(sweepPhasePct())}%
              </span>
            </div>
            <div class="dj-knobs">
              <div class="dj-knob">
                <span>energy</span>
                <div class="dj-knob-bar">
                  <i
                    style={{
                      width: `${Math.round(props.moods.energy * 100)}%`,
                    }}
                  />
                </div>
              </div>
              <div class="dj-knob">
                <span>bright</span>
                <div class="dj-knob-bar">
                  <i
                    style={{
                      width: `${Math.round(props.moods.brightness * 100)}%`,
                    }}
                  />
                </div>
              </div>
              <div class="dj-knob">
                <span>space</span>
                <div class="dj-knob-bar">
                  <i
                    style={{
                      width: `${Math.round(props.moods.space * 100)}%`,
                    }}
                  />
                </div>
              </div>
              <div class="dj-knob">
                <span>sweep</span>
                <div class="dj-knob-bar">
                  <i style={{ width: `${Math.round(sweepPhasePct())}%` }} />
                </div>
              </div>
            </div>
          </div>

          <div class="dj-master-card">
            <div class="dj-deck-label">
              <span>Master Bus</span>
              <span class="dj-mono">{formatDb(props.rig.master.level)}</span>
            </div>
            <div class="dj-master-chain dj-mono">
              Compressor → Tape Warmth 14.5kHz → Out
            </div>
          </div>
        </section>
      </div>
    </section>
  )
}
