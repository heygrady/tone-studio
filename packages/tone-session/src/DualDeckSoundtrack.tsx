import {
  createAudioEffect,
  createAudioNode,
} from '@heygrady/solid-tone/primitives'
import {
  type AudioHealthEvent,
  type AudioHealthSnapshot,
  createAudioMonitor,
  safeRamp,
} from '@heygrady/tone-core/nodes'
import { type Midi, STEPS_PER_BAR } from '@heygrady/tone-midi'
import {
  DeckMixer,
  type DeckMixerController,
  type DeckMixerSnapshot,
} from '@heygrady/tone-mixer'
import { Clock, useClock } from '@heygrady/tone-sequencer'
import type { Moods } from '@heygrady/tone-song'
import type { JSX } from '@solidjs/web'
import { createEffect, createSignal, onCleanup, Show, untrack } from 'solid-js'
import * as Tone from 'tone'
import type { MusicCue } from './director.js'
import {
  type DeckBarInspection,
  type DeckSlotAssignment,
  DualDeckSlot,
} from './DualDeckSlot.js'
import { defaultMixEngineer, type MixEngineer } from './mixEngineer.js'
import type { SynthInstrumentFactory } from './RigConsole.js'
import type { Rig, SoundMoods } from './session.js'

const DEFAULT_AHEAD = 0.3
const DEFAULT_FADE = 0.25
const VOLUME_GLIDE = 0.05

export interface DualDeckSoundtrackProps {
  /** Track loaded onto permanent Deck A. */
  readonly deckA: DeckSlotAssignment
  /** Track loaded onto Deck B (lazily latched permanently on first assignment). */
  readonly deckB?: DeckSlotAssignment | undefined
  /** Shared dual-deck mixer state machine (`createDeckMixer()`). */
  readonly mixer: DeckMixerController
  /** Whether playback is running. Default `true`. */
  readonly playing?: boolean | undefined
  /** Output volume in dB. Default `0`. */
  readonly volume?: number | undefined
  /** Fade duration in seconds when toggling `playing`. Default `0.25`. */
  readonly fade?: number | undefined
  /** Clock lookahead in seconds. Default `0.3`. */
  readonly ahead?: number | undefined
  /** Base journey moods. */
  readonly baseMoods?: Partial<Moods> | undefined
  /** Semantic game-state cue. */
  readonly cue?: MusicCue | undefined
  /** Explicit live mood overrides. */
  readonly moods?: Partial<Moods> | undefined
  /** Optional pluggable mix engineer. */
  readonly mixEngineer?: MixEngineer | undefined
  /** Optional muted part roles. */
  readonly mutedParts?: ReadonlySet<string> | undefined
  /** Optional soloed part role. */
  readonly soloPart?: string | null | undefined
  /** Optional custom synth factory. */
  readonly synthFactory?: SynthInstrumentFactory | undefined
  /** Called on every advancing bar on the shared clock. */
  readonly onBar?:
    | ((
        bar: number,
        at: number,
        snapshot: DeckMixerSnapshot,
        inspection?: DeckBarInspection
      ) => void)
    | undefined
  /** Called on beat-quantized mixer snapshot updates. */
  readonly onMixerSnapshot?: ((snapshot: DeckMixerSnapshot) => void) | undefined
  /** Called when Deck A's reverb is ready. */
  readonly onReady?: (() => void) | undefined
  /** Called with routed MIDI activity from active decks. */
  readonly onActivity?: ((midi: Midi) => void) | undefined
  /** Called with live mixed rig and moods from the active primary deck. */
  readonly onLiveRig?: ((rig: Rig, moods: SoundMoods) => void) | undefined
  /** Called when the audio health watchdog emits an event. */
  readonly onHealthEvent?: ((event: AudioHealthEvent) => void) | undefined
  /** Called periodically and on health events with the latest `AudioHealthSnapshot`. */
  readonly onHealthSnapshot?:
    | ((snapshot: AudioHealthSnapshot) => void)
    | undefined
}

function DualDeckOutputFader(props: {
  volume: number
  audible: boolean
  fade: number
  children?: JSX.Element
}): JSX.Element {
  let wasAudible = false
  const { Provider } = createAudioNode(props, {
    factory: () => new Tone.Volume(-Infinity),
    sync: (node, { volume, audible, fade }) => {
      const ramp = audible !== wasAudible ? fade : VOLUME_GLIDE
      wasAudible = audible
      safeRamp(node.volume, audible ? volume : -Infinity, ramp)
    },
  })
  return <Provider>{props.children}</Provider>
}

function DualDeckStage(props: {
  readonly deckA: DeckSlotAssignment
  readonly deckB?: DeckSlotAssignment | undefined
  readonly mixer: DeckMixerController
  readonly baseMoods?: Partial<Moods> | undefined
  readonly cue?: MusicCue | undefined
  readonly moods?: Partial<Moods> | undefined
  readonly mixEngineer: MixEngineer
  readonly mutedParts?: ReadonlySet<string> | undefined
  readonly soloPart?: string | null | undefined
  readonly synthFactory?: SynthInstrumentFactory | undefined
  readonly onStepIndex: (index: number) => void
  readonly onBar?:
    | ((
        bar: number,
        at: number,
        snapshot: DeckMixerSnapshot,
        inspection?: DeckBarInspection
      ) => void)
    | undefined
  readonly onMixerSnapshot?: ((snapshot: DeckMixerSnapshot) => void) | undefined
  readonly onReady?: (() => void) | undefined
  readonly onActivity?: ((midi: Midi) => void) | undefined
  readonly onLiveRig?: ((rig: Rig, moods: SoundMoods) => void) | undefined
}): JSX.Element {
  const clock = useClock()
  const [mixSnap, setMixSnap] = createSignal<DeckMixerSnapshot>(
    untrack(() => props.mixer.snapshot())
  )
  let inspectA: ((globalBar: number) => DeckBarInspection) | undefined
  let inspectB: ((globalBar: number) => DeckBarInspection) | undefined
  // One-way latch: Deck B stays unmounted (0 extra DSP nodes) until the first
  // crossfade/cue assigns a track to it, then stays permanently mounted.
  const [deckBMounted, setDeckBMounted] = createSignal(
    untrack(() => props.deckB !== undefined)
  )
  createEffect(
    () => props.deckB,
    (assigned) => {
      if (assigned !== undefined) setDeckBMounted(true)
    }
  )

  let lastReportedBar = -1
  let lastBeat = -1
  const leave = clock.listen({
    onStep({ index, at }) {
      props.onStepIndex(index)
      const beat = Math.floor(index / 4)
      const bar = Math.floor(index / STEPS_PER_BAR)
      const fractionalBar = index / STEPS_PER_BAR
      if (beat !== lastBeat || bar !== lastReportedBar) {
        lastBeat = beat
        const nextSnap = props.mixer.advance(fractionalBar)
        setMixSnap(nextSnap)
        props.onMixerSnapshot?.(nextSnap)
      }
      if (bar !== lastReportedBar) {
        lastReportedBar = bar
        const liveSnap = props.mixer.snapshot()
        const inspector =
          liveSnap.activeDeck === 'B' ? (inspectB ?? inspectA) : inspectA
        const inspection = inspector?.(bar)
        props.onBar?.(bar, at, liveSnap, inspection)
      }
    },
  })
  onCleanup(leave)

  return (
    <DeckMixer
      state={mixSnap().mix}
      renderDeckA={() => (
        <DualDeckSlot
          assignment={props.deckA}
          active={mixSnap().deckAActive}
          isPrimary={mixSnap().activeDeck === 'A'}
          baseMoods={props.baseMoods}
          cue={props.cue}
          moods={props.moods}
          mixEngineer={props.mixEngineer}
          mutedParts={props.mutedParts}
          soloPart={props.soloPart}
          synthFactory={props.synthFactory}
          onReady={props.onReady}
          onActivity={props.onActivity}
          onLiveRig={props.onLiveRig}
          onInspector={(fn) => {
            inspectA = fn
          }}
        />
      )}
      renderDeckB={() => (
        <Show when={deckBMounted() && props.deckB}>
          {(assignedB) => (
            <DualDeckSlot
              assignment={assignedB()}
              active={mixSnap().deckBActive}
              isPrimary={mixSnap().activeDeck === 'B'}
              baseMoods={props.baseMoods}
              cue={props.cue}
              moods={props.moods}
              mixEngineer={props.mixEngineer}
              mutedParts={props.mutedParts}
              soloPart={props.soloPart}
              synthFactory={props.synthFactory}
              onActivity={props.onActivity}
              onLiveRig={props.onLiveRig}
              onInspector={(fn) => {
                inspectB = fn
              }}
            />
          )}
        </Show>
      )}
    />
  )
}

/**
 * Overlapping Dual-Deck Soundtrack player mounting permanent Deck A and lazily
 * latched Deck B slots under a single shared `Clock` and `<DeckMixer>`.
 */
export function DualDeckSoundtrack(
  props: DualDeckSoundtrackProps
): JSX.Element {
  const [clockPlaying, setClockPlaying] = createSignal(false)
  let resumeStep = 0
  let stopTimer: number | undefined

  const monitor = !Tone.getContext().isOffline
    ? createAudioMonitor({ autoResume: true })
    : undefined
  let healthListener = untrack(() => props.onHealthEvent)
  createAudioEffect(
    () => props.onHealthEvent,
    (fn) => {
      healthListener = fn
    }
  )
  let snapshotListener = untrack(() => props.onHealthSnapshot)
  createAudioEffect(
    () => props.onHealthSnapshot,
    (fn) => {
      snapshotListener = fn
    }
  )
  if (monitor !== undefined) {
    const offHealth = monitor.onEvent((event) => {
      snapshotListener?.(monitor.snapshot())
      healthListener?.(event)
    })
    const snapshotTimer =
      typeof setInterval === 'function'
        ? setInterval(() => {
            snapshotListener?.(monitor.snapshot())
          }, 1000)
        : undefined
    onCleanup(() => {
      if (snapshotTimer !== undefined) clearInterval(snapshotTimer)
      offHealth()
      monitor.dispose()
    })
  }

  const clearStopTimer = () => {
    if (stopTimer === undefined) return
    Tone.getContext().clearTimeout(stopTimer)
    stopTimer = undefined
  }
  onCleanup(clearStopTimer)

  createAudioEffect(
    () => props.playing ?? true,
    (on) => {
      clearStopTimer()
      if (on) {
        setClockPlaying(true)
        return
      }
      const duration = untrack(() => Math.max(0, props.fade ?? DEFAULT_FADE))
      if (duration <= 0) {
        setClockPlaying(false)
        return
      }
      stopTimer = Tone.getContext().setTimeout(() => {
        stopTimer = undefined
        setClockPlaying(false)
      }, duration)
    }
  )

  const resolveTempo = (bar: number): number => {
    const snap = props.mixer.snapshot()
    if (
      snap.plan !== undefined &&
      snap.plan.fromTempo !== undefined &&
      snap.plan.toTempo !== undefined &&
      bar >= snap.plan.startBar
    ) {
      const p = Math.min(
        1,
        Math.max(0, (bar - snap.plan.startBar) / snap.plan.overlapBars)
      )
      return (
        snap.plan.fromTempo +
        (snap.plan.toTempo - snap.plan.fromTempo) *
          0.5 *
          (1 - Math.cos(Math.PI * p))
      )
    }
    return snap.tempo ?? props.deckA.sheet.tempo
  }

  return (
    <DualDeckOutputFader
      volume={props.volume ?? 0}
      audible={props.playing ?? true}
      fade={Math.max(0, props.fade ?? DEFAULT_FADE)}
    >
      <Clock
        tempo={resolveTempo}
        playing={clockPlaying()}
        startAt={() => resumeStep}
        ahead={props.ahead ?? DEFAULT_AHEAD}
      >
        <DualDeckStage
          deckA={props.deckA}
          deckB={props.deckB}
          mixer={props.mixer}
          baseMoods={props.baseMoods}
          cue={props.cue}
          moods={props.moods}
          mixEngineer={props.mixEngineer ?? defaultMixEngineer}
          mutedParts={props.mutedParts}
          soloPart={props.soloPart}
          synthFactory={props.synthFactory}
          onStepIndex={(index) => {
            resumeStep = index + 1
          }}
          onBar={props.onBar}
          onMixerSnapshot={props.onMixerSnapshot}
          onReady={props.onReady}
          onActivity={props.onActivity}
          onLiveRig={props.onLiveRig}
        />
      </Clock>
    </DualDeckOutputFader>
  )
}
