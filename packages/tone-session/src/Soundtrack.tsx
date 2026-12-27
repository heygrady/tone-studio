import {
  createAudioEffect,
  createAudioNode,
} from '@heygrady/solid-tone/primitives'
import { safeRamp } from '@heygrady/tone-core/nodes'
import { STEPS_PER_BAR } from '@heygrady/tone-midi'
import {
  Clock,
  createPatchBay,
  createSequencer,
  type PatchBay,
  useClock,
  useStep,
} from '@heygrady/tone-sequencer'
import type { Library, Moods, Seed, SongSheet } from '@heygrady/tone-song'
import type { JSX } from '@solidjs/web'
import { createMemo, createSignal, onCleanup, Show, untrack } from 'solid-js'
import * as Tone from 'tone'
import { turnKnobs } from './mixEngineer.js'
import { RigConsole } from './RigConsole.js'
import type { Rig, SoundMoods } from './session.js'
import { createSongWindow, type SongWindow } from './songWindow.js'

/** Default lookahead for Soundtrack's own clock, in seconds. */
const DEFAULT_AHEAD = 0.3
/** Default fade time for playing toggle, in seconds. */
const DEFAULT_FADE = 0.25
/** Glide time when changing volume while already playing, in seconds. */
const VOLUME_GLIDE = 0.05

export interface SoundtrackProps {
  /** Instruments, channels, groups, returns and master. */
  rig: Rig
  /** A single song sheet to play endlessly. */
  sheet?: SongSheet | undefined
  /**
   * One or more song sheets that play in order without end.
   * Takes precedence over `sheet` when non-empty.
   */
  sheets?: readonly SongSheet[] | undefined
  /**
   * Optional target sheet (or sheet name from `sheets`) when switching menus,
   * worlds, or game states. Transitions seamlessly at the next phrase boundary.
   */
  targetSheet?: SongSheet | string | undefined
  /** Pattern library for the sheets. */
  library: Library
  /** Which take. Default: the first sheet's seed. */
  seed?: Seed | undefined
  /** Whether music is playing. Smoothly fades in/out on toggle. Default true. */
  playing?: boolean | undefined
  /** Output volume in dB. Smoothly ramped. Default 0. */
  volume?: number | undefined
  /**
   * Live mood overrides from the game (each 0 to 1).
   * `energy`, `brightness`, and `space` glide knobs and sends immediately.
   * `energy`, `density`, `tension`, and `variation` feed into upcoming phrases.
   */
  moods?: Partial<Moods> | undefined
  /** How many seconds ahead Soundtrack's own clock plans. Default 0.3. */
  ahead?: number | undefined
  /** Fade duration in seconds when toggling `playing`. Default 0.25. */
  fade?: number | undefined
  /** Called when the reverb has made its room. Until then it is silent. */
  onReady?: (() => void) | undefined
}

function resolveSheets(
  sheet: SongSheet | undefined,
  sheets: readonly SongSheet[] | undefined,
  targetSheet: SongSheet | string | undefined
): readonly SongSheet[] {
  const base =
    sheets !== undefined && sheets.length > 0
      ? sheets
      : sheet !== undefined
        ? [sheet]
        : []
  if (targetSheet === undefined) return base
  const target =
    typeof targetSheet === 'string'
      ? base.find((item) => item.name === targetSheet)
      : targetSheet
  if (target === undefined) return base
  if (base.length === 0) return [target]
  const rest = base.filter(
    (item) => item !== target && item.name !== target.name
  )
  return [target, ...rest]
}

function sameSheets(a: readonly SongSheet[], b: readonly SongSheet[]): boolean {
  return a.length === b.length && a.every((sheet, i) => sheet === b[i])
}

function OutputFader(props: {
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

function SoundtrackRoom(props: {
  rig: Rig
  sheets: readonly SongSheet[]
  library: Library
  seed: Seed
  moods?: Partial<Moods> | undefined
  window: SongWindow
  patchBay: PatchBay
  onStepIndex: (index: number) => void
  onReady?: (() => void) | undefined
}): JSX.Element {
  const clock = useClock()
  const step = useStep()
  const sequencer = createSequencer(
    untrack(() => props.patchBay),
    clock
  )
  onCleanup(() => sequencer.dispose())

  let latestMoods: Partial<Moods> | undefined = untrack(() => props.moods)
  createAudioEffect(
    () => props.moods,
    (moods) => {
      latestMoods = moods
    }
  )

  // Warm the first window immediately so the very first step has notes ready.
  const initial = untrack(() => props.window).advance(0, latestMoods)
  if (initial.changed) {
    sequencer.load(initial.clips, { loop: false, from: initial.from })
  }

  // Advance the rolling window as the clock ticks.
  const leave = clock.listen({
    onStep({ index }) {
      props.onStepIndex(index)
      const update = props.window.advance(index, latestMoods)
      if (update.changed) {
        sequencer.load(update.clips, { loop: false, from: update.from })
      }
    },
  })
  onCleanup(leave)

  // Seamlessly switch to new sheets, library, or seed at the next phrase boundary.
  let activeSheets: readonly SongSheet[] = untrack(() => props.sheets)
  let activeLibrary: Library = untrack(() => props.library)
  let activeSeed: Seed = untrack(() => props.seed)

  createAudioEffect(
    () => ({
      sheets: props.sheets,
      library: props.library,
      seed: props.seed,
    }),
    ({ sheets, library, seed }) => {
      if (
        sheets.length === 0 ||
        (sameSheets(sheets, activeSheets) &&
          library === activeLibrary &&
          seed === activeSeed)
      ) {
        return
      }
      activeSheets = sheets
      activeLibrary = library
      activeSeed = seed
      const update = props.window.switchTo(sheets, library, seed, latestMoods)
      if (update.changed) {
        sequencer.load(update.clips, { loop: false, from: update.from })
      }
    }
  )

  const tempo = createMemo(() =>
    props.window.findTempo(Math.floor(step() / STEPS_PER_BAR))
  )

  const rig = createMemo(() => {
    const sheetMoods = props.window.findMoods(step() / STEPS_PER_BAR)
    const override = props.moods
    const effective: SoundMoods = {
      energy: override?.energy ?? sheetMoods.energy,
      brightness: override?.brightness ?? sheetMoods.brightness,
      space: override?.space ?? sheetMoods.space,
    }
    return turnKnobs(props.rig, effective)
  })

  return (
    <RigConsole
      rig={rig()}
      tempo={tempo()}
      patchBay={props.patchBay}
      onReady={props.onReady}
    />
  )
}

function SoundtrackPlayer(props: {
  rig: Rig
  sheets: readonly SongSheet[]
  library: Library
  seed: Seed
  playing: boolean
  volume: number
  moods?: Partial<Moods> | undefined
  ahead: number
  fade: number
  onReady?: (() => void) | undefined
}): JSX.Element {
  const patchBay = createPatchBay()
  const [clockPlaying, setClockPlaying] = createSignal(false)
  let resumeStep = 0
  let stopTimer: number | undefined

  const clearStopTimer = () => {
    if (stopTimer === undefined) return
    Tone.getContext().clearTimeout(stopTimer)
    stopTimer = undefined
  }
  onCleanup(clearStopTimer)

  createAudioEffect(
    () => props.playing,
    (on) => {
      clearStopTimer()
      if (on) {
        setClockPlaying(true)
        return
      }
      const duration = untrack(() => props.fade)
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

  const songWindow = createSongWindow(
    untrack(() => props.sheets),
    untrack(() => props.library),
    untrack(() => props.seed)
  )

  return (
    <OutputFader
      volume={props.volume}
      audible={props.playing}
      fade={props.fade}
    >
      <Clock
        tempo={(bar) => songWindow.findTempo(bar)}
        playing={clockPlaying()}
        startAt={resumeStep}
        ahead={props.ahead}
      >
        <SoundtrackRoom
          rig={props.rig}
          sheets={props.sheets}
          library={props.library}
          seed={props.seed}
          moods={props.moods}
          window={songWindow}
          patchBay={patchBay}
          onStepIndex={(index) => {
            resumeStep = index + 1
          }}
          onReady={props.onReady}
        />
      </Clock>
    </OutputFader>
  )
}

/**
 * Live endless music player for games.
 *
 * Composes a few bars ahead using `startSong` on its own clock (default 0.3s
 * lookahead, leaving the game's low-latency `lookAhead` untouched), glides
 * live mood overrides smoothly via the mix engineer, fades cleanly on
 * `playing` toggle, and connects to whatever audio node is around it.
 */
export function Soundtrack(props: SoundtrackProps): JSX.Element {
  const sheets = createMemo(() =>
    resolveSheets(props.sheet, props.sheets, props.targetSheet)
  )
  const hasSheets = createMemo(() => sheets().length > 0)
  const seed = createMemo(() => props.seed ?? sheets()[0]?.seed ?? 0)
  const wantPlaying = createMemo(() => (props.playing ?? true) && hasSheets())
  const fade = createMemo(() => Math.max(0, props.fade ?? DEFAULT_FADE))

  return (
    <Show when={hasSheets()}>
      <SoundtrackPlayer
        rig={props.rig}
        sheets={sheets()}
        library={props.library}
        seed={seed()}
        playing={wantPlaying()}
        volume={props.volume ?? 0}
        moods={props.moods}
        ahead={props.ahead ?? DEFAULT_AHEAD}
        fade={fade()}
        onReady={props.onReady}
      />
    </Show>
  )
}
