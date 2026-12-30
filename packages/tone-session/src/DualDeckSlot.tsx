import { createAudioEffect } from '@heygrady/solid-tone/primitives'
import { type Midi, STEPS_PER_BAR } from '@heygrady/tone-midi'
import {
  createPatchBay,
  createSequencer,
  useClock,
  useStep,
} from '@heygrady/tone-sequencer'
import type {
  BarInspection,
  Library,
  Moods,
  Seed,
  SongSheet,
} from '@heygrady/tone-song'
import type { JSX } from '@solidjs/web'
import { createMemo, onCleanup, untrack } from 'solid-js'
import { cueMoods, type MusicCue } from './director.js'
import {
  type MixEngineer,
  type MixSpotlight,
  resolveBarMixState,
  spotlightFromPlan,
  tonicSubHzFromKey,
} from './mixEngineer.js'
import {
  backbeatDelayForStyle,
  chordStrumForStyle,
  grooveForStyle,
  type ResolvedProduction,
} from './production.js'
import { RigConsole, type SynthInstrumentFactory } from './RigConsole.js'
import type { Rig, SoundMoods } from './session.js'
import { createSongWindow, type SongWindow } from './songWindow.js'
import { mutateRig } from './timbreDna.js'

/** Track assignment loaded onto one permanent deck slot (`A` or `B`). */
export interface DeckSlotAssignment {
  readonly trackKey: string
  readonly sheet: SongSheet
  readonly rig: Rig
  readonly library: Library
  readonly seed: Seed
  readonly startBar: number
  readonly production: ResolvedProduction
}

/** Synchronous bar inspection snapshot from an active dual-deck slot. */
export interface DeckBarInspection {
  readonly plan?: BarInspection | undefined
  readonly spotlight?: MixSpotlight | undefined
  readonly key?: string | undefined
}

export interface DualDeckSlotProps {
  readonly assignment: DeckSlotAssignment
  readonly active: boolean
  readonly isPrimary?: boolean | undefined
  readonly baseMoods?: Partial<Moods> | undefined
  readonly cue?: MusicCue | undefined
  readonly moods?: Partial<Moods> | undefined
  readonly mixEngineer: MixEngineer
  readonly mutedParts?: ReadonlySet<string> | undefined
  readonly soloPart?: string | null | undefined
  readonly synthFactory?: SynthInstrumentFactory | undefined
  readonly onReady?: (() => void) | undefined
  readonly onActivity?: ((midi: Midi) => void) | undefined
  readonly onLiveRig?: ((rig: Rig, moods: SoundMoods) => void) | undefined
  readonly onInspector?:
    | ((inspect: (globalBar: number) => DeckBarInspection) => void)
    | undefined
}

function mergeMoods(
  base: Partial<Moods> | undefined,
  cue: MusicCue | undefined,
  explicit: Partial<Moods> | undefined
): Partial<Moods> | undefined {
  const fromCue = cue === undefined ? undefined : cueMoods(cue)
  if (base === undefined && fromCue === undefined && explicit === undefined) {
    return undefined
  }
  const energy = explicit?.energy ?? fromCue?.energy ?? base?.energy
  const brightness =
    explicit?.brightness ?? fromCue?.brightness ?? base?.brightness
  const space = explicit?.space ?? fromCue?.space ?? base?.space
  const density = explicit?.density ?? fromCue?.density ?? base?.density
  const tension = explicit?.tension ?? fromCue?.tension ?? base?.tension
  const variation = explicit?.variation ?? fromCue?.variation ?? base?.variation
  return {
    ...(energy !== undefined && { energy }),
    ...(brightness !== undefined && { brightness }),
    ...(space !== undefined && { space }),
    ...(density !== undefined && { density }),
    ...(tension !== undefined && { tension }),
    ...(variation !== undefined && { variation }),
  }
}

function buildWindow(assignment: DeckSlotAssignment): SongWindow {
  const prod = assignment.production
  const humanize =
    prod.humanize !== undefined
      ? grooveForStyle(assignment.sheet.style)
      : undefined
  return createSongWindow(
    [assignment.sheet],
    assignment.library,
    assignment.seed,
    humanize !== undefined || prod.effects || prod.breathe || prod.interlock
      ? {
          ...(humanize !== undefined && { humanize }),
          ...(prod.effects && { effects: true }),
          ...(prod.breathe && { breathe: true }),
          ...(prod.interlock && { interlock: true }),
        }
      : undefined
  )
}

/**
 * Single permanent DJ deck slot with its own `SongWindow`, `Sequencer`,
 * `PatchBay`, and `RigConsole` (isolated delay/reverb tails at its own tempo),
 * synchronized to the parent shared `Clock`.
 */
export function DualDeckSlot(props: DualDeckSlotProps): JSX.Element {
  const clock = useClock()
  const step = useStep()
  const patchBay = createPatchBay()

  let activityListener = untrack(() => props.onActivity)
  createAudioEffect(
    () => props.onActivity,
    (fn) => {
      activityListener = fn
    }
  )

  const router = {
    play(midi: Midi) {
      patchBay.play(midi)
      if (activityListener !== undefined) {
        try {
          activityListener(midi)
        } catch {
          // Visualizer / telemetry taps must never disrupt audio playback.
        }
      }
    },
  }

  const sequencer = createSequencer(router, clock)
  onCleanup(() => sequencer.dispose())

  let currentAssignment = untrack(() => props.assignment)
  let isActive = untrack(() => props.active)
  let latestMoods = untrack(() =>
    mergeMoods(props.baseMoods, props.cue, props.moods)
  )
  let songWindow = buildWindow(currentAssignment)
  let loadedClips = false

  const feelFor = (assignment: DeckSlotAssignment) => {
    if (assignment.production.humanize === undefined) {
      return { backbeatDelayMs: 0, chordStrumMs: 0 }
    }
    return {
      backbeatDelayMs: backbeatDelayForStyle(
        assignment.sheet.style,
        assignment.sheet.tempo
      ),
      chordStrumMs: chordStrumForStyle(assignment.sheet.style),
    }
  }

  const warmWindow = (assignment: DeckSlotAssignment, localStep: number) => {
    const update = songWindow.advance(Math.max(0, localStep), latestMoods)
    if (update.changed) {
      const feel = feelFor(assignment)
      sequencer.load(update.clips, {
        loop: false,
        from: update.from + assignment.startBar,
        backbeatDelayMs: feel.backbeatDelayMs,
        chordStrumMs: feel.chordStrumMs,
      })
      loadedClips = true
    }
  }

  // Warm bar 0 immediately so the deck is ready before its startBar arrives.
  warmWindow(currentAssignment, 0)

  const inspectAt = (globalBar: number): DeckBarInspection => {
    const barInDeck = Math.max(
      0,
      Math.floor(globalBar) - currentAssignment.startBar
    )
    const plan = songWindow.findPlan(barInDeck)
    const spotlight = spotlightFromPlan(plan)
    const songKey = songWindow.findKey(barInDeck)
    return {
      ...(plan !== undefined && { plan }),
      ...(spotlight !== undefined && { spotlight }),
      key: `${songKey.root} ${songKey.mode}`,
    }
  }
  untrack(() => props.onInspector)?.(inspectAt)

  createAudioEffect(
    () => ({
      baseMoods: props.baseMoods,
      cue: props.cue,
      moods: props.moods,
    }),
    ({ baseMoods, cue, moods }) => {
      latestMoods = mergeMoods(baseMoods, cue, moods)
    }
  )

  createAudioEffect(
    () => props.active,
    (active) => {
      isActive = active
      if (!active && loadedClips) {
        sequencer.load([], { loop: false })
        loadedClips = false
      }
    }
  )

  createAudioEffect(
    () => props.assignment,
    (next) => {
      if (next.trackKey === currentAssignment.trackKey) return
      currentAssignment = next
      songWindow = buildWindow(next)
      loadedClips = false
      warmWindow(next, 0)
    }
  )

  const leave = clock.listen({
    onStep({ index }) {
      if (!isActive) {
        if (loadedClips) {
          sequencer.load([], { loop: false })
          loadedClips = false
        }
        return
      }
      const localStep = index - currentAssignment.startBar * STEPS_PER_BAR
      if (localStep < 0) return
      warmWindow(currentAssignment, localStep)
    },
  })
  onCleanup(leave)

  const mixStep = createMemo(() => Math.floor(step() / 4) * 4)
  const localBar = createMemo(() =>
    Math.max(
      0,
      Math.floor(mixStep() / STEPS_PER_BAR) - props.assignment.startBar
    )
  )

  const effectiveMoods = createMemo((): SoundMoods => {
    const sheetMoods = songWindow.findMoods(localBar())
    const merged = mergeMoods(props.baseMoods, props.cue, props.moods)
    return {
      energy: merged?.energy ?? sheetMoods.energy,
      brightness: merged?.brightness ?? sheetMoods.brightness,
      space: merged?.space ?? sheetMoods.space,
    }
  })

  const dnaRig = createMemo(() => {
    const { sheet, seed, rig, production } = props.assignment
    return production.timbreDna > 0
      ? mutateRig(rig, `${sheet.name}:${seed}`, production.timbreDna)
      : rig
  })

  const tonicRoot = createMemo(() => songWindow.findKey(localBar()).root)
  const tonicMidi = createMemo(() => tonicSubHzFromKey(tonicRoot()).rootMidi)

  const mixedRig = createMemo(
    () =>
      resolveBarMixState(dnaRig(), {
        moods: effectiveMoods(),
        step: mixStep(),
        plan: songWindow.findPlan(localBar()),
        tonicRoot: tonicRoot(),
        mixEngineer: props.mixEngineer,
      }).rig
  )

  createAudioEffect(
    () => ({
      primary: props.isPrimary === true,
      rig: mixedRig(),
      moods: effectiveMoods(),
      notify: props.onLiveRig,
    }),
    (entry) => {
      if (!entry.primary || entry.notify === undefined) return
      entry.notify(entry.rig, entry.moods)
    }
  )

  return (
    <RigConsole
      rig={mixedRig()}
      tempo={props.assignment.sheet.tempo}
      rootMidi={tonicMidi()}
      patchBay={patchBay}
      mutedParts={props.mutedParts}
      soloPart={props.soloPart}
      synthFactory={props.synthFactory}
      onReady={props.onReady}
    />
  )
}
