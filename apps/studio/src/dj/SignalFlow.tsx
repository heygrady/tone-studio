import type { Rig, SoundMoods } from '@heygrady/tone-session'
import type { BarInspection } from '@heygrady/tone-song'
import type { JSX } from '@solidjs/web'
import { createMemo, For, Show } from 'solid-js'
import { formatDb } from '../shared/format.js'
import { DJ_STATIONS, type DjSnapshot, TRANSITION_LABELS } from './djAdapter.js'

export interface SignalFlowProps {
  readonly snapshot: DjSnapshot
  readonly rig: Rig
  readonly moods: SoundMoods
  readonly playing: boolean
  readonly activeParts: ReadonlySet<string>
  readonly plan?: BarInspection | undefined
}

const PATTERN_PARTS = [
  'drums',
  'bass',
  'chords',
  'arp',
  'lead',
  'fill',
] as const

/**
 * Clean 2-column Deck Overview sitting directly under the transport bar:
 * - Left: dynamic station Journey Arc + Deck A / Deck B cards
 * - Right: Live Pattern Matrix + MixEngineer Live State
 */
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

  const sweepPhasePct = createMemo(
    () => ((props.snapshot.barInTrack % 8) / 8) * 100
  )

  const formatBpmDelta = (delta: number): string => {
    if (delta === 0) return '±0 BPM'
    return delta > 0 ? `+${delta} BPM` : `${delta} BPM`
  }

  return (
    <section class="dj-patchbay-wrap" aria-label="Deck overview">
      <div class="dj-patchbay dj-overview">
        {/* Left — Dynamic Journey Arc + Deck A / Deck B */}
        <section class="dj-col">
          <div class="dj-col-header">
            <h2>Station Arc &amp; Decks</h2>
            <span class="dj-col-tag dj-mono">
              {props.snapshot.station.arc.length} stages ·{' '}
              {props.snapshot.current.rigId}
            </span>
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

          <div class="dj-deck-pair">
            <article class="dj-deck-card active">
              <div class="dj-deck-label">
                <span>Deck A · Now Playing</span>
                <span class="dj-badge cyan">
                  {props.snapshot.current.rigId}
                </span>
              </div>
              <div
                class="dj-deck-title"
                title={`Track #${props.snapshot.current.index} · ${props.snapshot.current.sheet.name}`}
              >
                Track #{props.snapshot.current.index} ·{' '}
                {props.snapshot.current.sheet.name}
              </div>
              <div
                class="dj-deck-sub dj-mono"
                title={`${props.snapshot.current.style} · ${props.snapshot.current.form} · ${props.snapshot.current.key} · ${props.snapshot.current.tempo} BPM`}
              >
                {props.snapshot.current.style} · {props.snapshot.current.form} ·{' '}
                {props.snapshot.current.key} · {props.snapshot.current.tempo}{' '}
                BPM
              </div>
              <div class="dj-deck-badges">
                <span class="dj-badge cyan">
                  {props.snapshot.station.shortLabel}
                </span>
                <span class="dj-badge violet">
                  {props.snapshot.current.camelot}
                </span>
              </div>
            </article>

            <article class="dj-deck-card next">
              <div class="dj-deck-label">
                <span>Deck B · Up Next</span>
                <span class="dj-badge amber">
                  {TRANSITION_LABELS[props.snapshot.next.transitionStyle]}
                </span>
              </div>
              <div
                class="dj-deck-title"
                title={`Track #${props.snapshot.next.index} · ${props.snapshot.next.sheet.name}`}
              >
                Track #{props.snapshot.next.index} ·{' '}
                {props.snapshot.next.sheet.name}
              </div>
              <div
                class="dj-deck-sub dj-mono"
                title={`${props.snapshot.next.style} · ${props.snapshot.next.key} · ${props.snapshot.next.tempo} BPM (${formatBpmDelta(props.snapshot.next.bpmDelta)})`}
              >
                {props.snapshot.next.style} · {props.snapshot.next.key} ·{' '}
                {props.snapshot.next.tempo} BPM (
                {formatBpmDelta(props.snapshot.next.bpmDelta)})
              </div>
              <div class="dj-deck-badges">
                <span class="dj-badge violet">
                  {props.snapshot.next.keyRelation}
                </span>
                <span class="dj-badge cyan">
                  Rig: {props.snapshot.next.rigId}
                </span>
                <span class="dj-badge pink">
                  In {props.snapshot.barsToTransition}b
                </span>
                <Show
                  when={
                    props.snapshot.next.stationId !== props.snapshot.station.id
                  }
                >
                  <span class="dj-badge amber">
                    →{' '}
                    {DJ_STATIONS.find(
                      (s) => s.id === props.snapshot.next.stationId
                    )?.shortLabel ?? props.snapshot.next.stationId}
                  </span>
                </Show>
              </div>
            </article>
          </div>
        </section>

        {/* Right — Live Pattern Matrix + MixEngineer State */}
        <section class="dj-col">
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

          <div class="dj-mood-card">
            <div class="dj-deck-label">
              <span>MixEngineer Live State</span>
              <span class="dj-mono">
                8-bar sweep {Math.round(sweepPhasePct())}% · Master{' '}
                {formatDb(props.rig.master.level)}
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
        </section>
      </div>
    </section>
  )
}
