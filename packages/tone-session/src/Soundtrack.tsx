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
import {
  type Library,
  type Moods,
  reinterpretSheet,
  type Seed,
  type SongSheet,
  type StyleName,
  type StyleProfile,
} from '@heygrady/tone-song'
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

/** Live playback position and pending transition status from `<Soundtrack>`. */
export interface SoundtrackStatus {
  bar: number
  activeSheet: string
  pendingSheet?: string | undefined
  switchBar?: number | undefined
}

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
   * worlds, or game states. Transitions at the next phrase boundary via
   * `startSong.transitionTo` with voice-led chords and cosine tempo glide.
   */
  targetSheet?: SongSheet | string | undefined
  /**
   * Optional style preset or custom profile to re-interpret the active sheet(s)
   * via `reinterpretSheet`. Changing `style` transitions at the next phrase boundary.
   */
  style?: StyleName | StyleProfile | undefined
  /**
   * Bars over which tempo glides across sheet/style transitions. Default 8.
   * Pass `0` for an instant tempo change at the phrase boundary.
   */
  tempoBars?: number | undefined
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
  /** Called as bars advance or a phrase-boundary transition is queued. */
  onStatus?: ((status: SoundtrackStatus) => void) | undefined
}

function baseSheets(
  sheet: SongSheet | undefined,
  sheets: readonly SongSheet[] | undefined
): readonly SongSheet[] {
  if (sheets !== undefined && sheets.length > 0) return sheets
  if (sheet !== undefined) return [sheet]
  return []
}

function applyStyle(
  sheet: SongSheet,
  style: StyleName | StyleProfile | undefined,
  library: Library
): SongSheet {
  return style === undefined
    ? sheet
    : reinterpretSheet(sheet, style, { library })
}

function resolvePlaylist(
  base: readonly SongSheet[],
  targetSheet: SongSheet | string | undefined,
  style: StyleName | StyleProfile | undefined,
  library: Library
): {
  sheets: readonly SongSheet[]
  target: SongSheet | undefined
} {
  const targetRaw =
    targetSheet === undefined
      ? undefined
      : typeof targetSheet === 'string'
        ? base.find((item) => item.name === targetSheet)
        : targetSheet

  const ordered =
    targetRaw === undefined
      ? base
      : [
          targetRaw,
          ...base.filter(
            (item) => item !== targetRaw && item.name !== targetRaw.name
          ),
        ]

  const styled = ordered.map((item) => applyStyle(item, style, library))
  return {
    sheets: styled,
    target: targetRaw === undefined ? undefined : styled[0],
  }
}

function sameSheets(a: readonly SongSheet[], b: readonly SongSheet[]): boolean {
  return (
    a.length === b.length &&
    a.every((sheet, i) => sheet === b[i] || sheet.name === b[i]?.name)
  )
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
  target?: SongSheet | undefined
  tempoBars?: number | undefined
  moods?: Partial<Moods> | undefined
  window: SongWindow
  patchBay: PatchBay
  onStepIndex: (index: number) => void
  onReady?: (() => void) | undefined
  onStatus?: ((status: SoundtrackStatus) => void) | undefined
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
  let lastReportedBar = -1
  let pending: { sheet: string; switchBar: number } | undefined

  const emitStatus = (bar: number) => {
    if (pending !== undefined && bar >= pending.switchBar) {
      pending = undefined
    }
    const activeSheet = props.window.findSheet(bar).name
    props.onStatus?.({
      bar,
      activeSheet,
      ...(pending !== undefined && {
        pendingSheet: pending.sheet,
        switchBar: pending.switchBar,
      }),
    })
  }

  const leave = clock.listen({
    onStep({ index }) {
      props.onStepIndex(index)
      const update = props.window.advance(index, latestMoods)
      if (update.changed) {
        sequencer.load(update.clips, { loop: false, from: update.from })
      }
      const bar = Math.floor(index / STEPS_PER_BAR)
      if (bar !== lastReportedBar) {
        lastReportedBar = bar
        emitStatus(bar)
      }
    },
  })
  onCleanup(leave)

  // Seamlessly steer to new target sheet, playlist, or style at the next
  // phrase boundary via startSong.transitionTo / startSong.setSheets.
  let activeSheets: readonly SongSheet[] = untrack(() => props.sheets)
  let activeTarget: SongSheet | undefined = untrack(() => props.target)

  createAudioEffect(
    () => ({
      sheets: props.sheets,
      target: props.target,
      tempoBars: props.tempoBars,
    }),
    ({ sheets, target, tempoBars }) => {
      if (sheets.length === 0) return
      const options = tempoBars === undefined ? undefined : { tempoBars }
      if (target !== undefined && target.name !== activeTarget?.name) {
        activeTarget = target
        activeSheets = sheets
        const switchBar = props.window.transitionTo(target, options)
        pending = { sheet: target.name, switchBar }
        emitStatus(Math.max(0, lastReportedBar))
        return
      }
      if (!sameSheets(sheets, activeSheets)) {
        activeSheets = sheets
        activeTarget = target
        const switchBar = props.window.setSheets(sheets, options)
        const nextName = sheets[0]?.name
        if (nextName !== undefined) {
          pending = { sheet: nextName, switchBar }
          emitStatus(Math.max(0, lastReportedBar))
        }
      }
    }
  )

  // Lock delay sync to the active sheet's target tempo rather than the bar-by-bar
  // tempo glide so PingPongDelay never pitch-warbles across transitions.
  const delayTempo = createMemo(
    () => props.window.findSheet(Math.floor(step() / STEPS_PER_BAR)).tempo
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
      tempo={delayTempo()}
      patchBay={props.patchBay}
      onReady={props.onReady}
    />
  )
}

function SoundtrackPlayer(props: {
  rig: Rig
  sheets: readonly SongSheet[]
  target?: SongSheet | undefined
  tempoBars?: number | undefined
  library: Library
  seed: Seed
  playing: boolean
  volume: number
  moods?: Partial<Moods> | undefined
  ahead: number
  fade: number
  onReady?: (() => void) | undefined
  onStatus?: ((status: SoundtrackStatus) => void) | undefined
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
          target={props.target}
          tempoBars={props.tempoBars}
          moods={props.moods}
          window={songWindow}
          patchBay={patchBay}
          onStepIndex={(index) => {
            resumeStep = index + 1
          }}
          onReady={props.onReady}
          onStatus={props.onStatus}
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
 * live mood overrides smoothly via the mix engineer, transitions smoothly
 * between sheets and styles via `startSong.transitionTo` with voice-led chords
 * and cosine tempo glide, fades cleanly on `playing` toggle, and connects to
 * whatever audio node is around it.
 */
export function Soundtrack(props: SoundtrackProps): JSX.Element {
  const playlist = createMemo(() =>
    resolvePlaylist(
      baseSheets(props.sheet, props.sheets),
      props.targetSheet,
      props.style,
      props.library
    )
  )
  const hasSheets = createMemo(() => playlist().sheets.length > 0)
  const seed = createMemo(() => props.seed ?? playlist().sheets[0]?.seed ?? 0)
  const wantPlaying = createMemo(() => (props.playing ?? true) && hasSheets())
  const fade = createMemo(() => Math.max(0, props.fade ?? DEFAULT_FADE))

  return (
    <Show when={hasSheets()}>
      <SoundtrackPlayer
        rig={props.rig}
        sheets={playlist().sheets}
        target={playlist().target}
        tempoBars={props.tempoBars}
        library={props.library}
        seed={seed()}
        playing={wantPlaying()}
        volume={props.volume ?? 0}
        moods={props.moods}
        ahead={props.ahead ?? DEFAULT_AHEAD}
        fade={fade()}
        onReady={props.onReady}
        onStatus={props.onStatus}
      />
    </Show>
  )
}
