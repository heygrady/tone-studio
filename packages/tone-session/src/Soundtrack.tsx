import {
  createAudioEffect,
  createAudioNode,
} from '@heygrady/solid-tone/primitives'
import {
  type AudioHealthEvent,
  createAudioMonitor,
  safeRamp,
} from '@heygrady/tone-core/nodes'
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
  type BarInspection,
  type DjTransitionStyle,
  type GenrePack,
  type Library,
  type Moods,
  reinterpretSheet,
  type Seed,
  type SongSheet,
  type StyleName,
  type StyleProfile,
} from '@heygrady/tone-song'
import type { JSX } from '@solidjs/web'
import {
  createMemo,
  createSignal,
  For,
  onCleanup,
  Show,
  untrack,
} from 'solid-js'
import * as Tone from 'tone'
import { cueMoods, type MusicCue } from './director.js'
import {
  defaultMixEngineer,
  type MixEngineer,
  phrasePhaseAt,
} from './mixEngineer.js'
import {
  type ProductionMode,
  type ResolvedProduction,
  resolveProduction,
} from './production.js'
import { RigConsole } from './RigConsole.js'
import type { Rig, SoundMoods } from './session.js'
import { createSongWindow, type SongWindow } from './songWindow.js'
import { mutateRig } from './timbreDna.js'

export {
  type ProductionMode,
  type ProductionOptions,
  type ResolvedProduction,
  resolveProduction,
  STUDIO_HUMANIZE,
  STUDIO_PRODUCTION,
} from './production.js'

/** Default lookahead for Soundtrack's own clock, in seconds. */
const DEFAULT_AHEAD = 0.3
/** Default fade time for playing toggle, in seconds. */
const DEFAULT_FADE = 0.25
/** Glide time when changing volume while already playing, in seconds. */
const VOLUME_GLIDE = 0.05
/** Fallback empty library for self-contained sheets that carry their own patterns. */
const EMPTY_LIBRARY: Library = { patterns: {}, progressions: {} }

/** Live playback position and pending transition status from `<Soundtrack>`. */
export interface SoundtrackStatus {
  bar: number
  activeSheet: string
  pendingSheet?: string | undefined
  switchBar?: number | undefined
  plan?: BarInspection | undefined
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
  /**
   * Transition choreography used across the final 2 bars before a sheet/style
   * handoff (`'riser-drop' | 'bass-swap' | 'filter-wash' | 'ambient-bridge'`).
   */
  transitionStyle?: DjTransitionStyle | undefined
  /**
   * Optional `GenrePack` supplying default `library` and `sheets` when omitted.
   */
  pack?: GenrePack | undefined
  /**
   * Pattern library for the sheets. Optional when `pack` is passed or when
   * every `sheet` is self-contained with its own `patterns` and `progressions`.
   */
  library?: Library | undefined
  /** Which take. Default: the first sheet's seed. */
  seed?: Seed | undefined
  /** Whether music is playing. Smoothly fades in/out on toggle. Default true. */
  playing?: boolean | undefined
  /** Output volume in dB. Smoothly ramped. Default 0. */
  volume?: number | undefined
  /**
   * Semantic game-state cue (`'calm' | 'cruise' | 'build' | 'peak' | 'breather' | 'tension'`).
   * Merged beneath explicit `moods` overrides.
   */
  cue?: MusicCue | undefined
  /**
   * Live mood overrides from the game (each 0 to 1).
   * `energy`, `brightness`, and `space` glide knobs and sends immediately.
   * `energy`, `density`, `tension`, and `variation` feed into upcoming phrases.
   */
  moods?: Partial<Moods> | undefined
  /**
   * Production pipeline preset or overrides. Defaults to `'studio'` (full
   * calibrated humanize, effects, breathe, interlock, and in-place Timbral DNA).
   * Pass `'raw'` to disable all production layers.
   */
  production?: ProductionMode | undefined
  /**
   * Pluggable mix engineer transforming the rig for live moods and phrase phase.
   * Defaults to `defaultMixEngineer`.
   */
  mixEngineer?: MixEngineer | undefined
  /** How many seconds ahead Soundtrack's own clock plans. Default 0.3. */
  ahead?: number | undefined
  /** Fade duration in seconds when toggling `playing` or crossfading rigs. Default 0.25. */
  fade?: number | undefined
  /** Called when the reverb has made its room. Until then it is silent. */
  onReady?: (() => void) | undefined
  /** Called as bars advance or a phrase-boundary transition is queued. */
  onStatus?: ((status: SoundtrackStatus) => void) | undefined
  /** Called on mount and whenever the active musical key changes (e.g. `"A minor"`). */
  onKeyChange?: ((key: string) => void) | undefined
  /**
   * Optional live MIDI activity tap invoked for every routed MIDI event across
   * rig crossfades. Safe for visualizers and signal-flow patchbays.
   */
  onActivity?: ((midi: Parameters<PatchBay['play']>[0]) => void) | undefined
  /**
   * Optional introspection hook called whenever the active slot's mixed rig
   * or effective live moods update (quantized to beat boundaries).
   */
  onLiveRig?: ((rig: Rig, moods: SoundMoods) => void) | undefined
  /**
   * Optional audio health watchdog callback receiving `nan-poison`,
   * `silent-dropout`, `context-suspended`, `node-budget-high`, `audio-error`,
   * and `recovered` events from the master output monitor.
   */
  onHealthEvent?: ((event: AudioHealthEvent) => void) | undefined
}

function baseSheets(
  sheet: SongSheet | undefined,
  sheets: readonly SongSheet[] | undefined,
  pack: GenrePack | undefined
): readonly SongSheet[] {
  if (sheets !== undefined && sheets.length > 0) return sheets
  if (sheet !== undefined) return [sheet]
  if (pack !== undefined && pack.sheets.length > 0) return pack.sheets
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

const EQUAL_POWER_POINTS = 16

function equalPowerCurve(from: number, to: number): number[] {
  const curve: number[] = []
  for (let i = 0; i < EQUAL_POWER_POINTS; i++) {
    const t = i / (EQUAL_POWER_POINTS - 1)
    if (to >= from) {
      curve.push(from + (to - from) * Math.sin(t * Math.PI * 0.5))
    } else {
      curve.push(to + (from - to) * Math.cos(t * Math.PI * 0.5))
    }
  }
  return curve
}

function SlotFader(props: {
  initialGain: number
  gain: number
  fade: number
  children?: JSX.Element
}): JSX.Element {
  let current = untrack(() => props.initialGain)
  const { Provider } = createAudioNode(props, {
    factory: () => new Tone.Gain(untrack(() => props.initialGain)),
    sync: (node, { gain, fade }) => {
      if (gain === current) return
      const from = current
      current = gain
      if (fade <= 0) {
        safeRamp(node.gain, gain, 0)
        return
      }
      const startTime = Tone.now()
      try {
        node.gain.cancelAndHoldAtTime(startTime)
        node.gain.setValueCurveAtTime(
          equalPowerCurve(from, gain),
          startTime,
          fade
        )
      } catch {
        safeRamp(node.gain, gain, fade, startTime)
      }
    },
  })
  return <Provider>{props.children}</Provider>
}

interface RigSlot {
  readonly id: number
  readonly rig: Rig
  readonly patchBay: PatchBay
  readonly initialGain: number
  readonly gain: () => number
  readonly setGain: (value: number) => void
  readonly fade: () => number
  readonly setFade: (value: number) => void
}

function makeRigSlot(
  id: number,
  rig: Rig,
  patchBay: PatchBay,
  initialGain: number,
  targetGain: number,
  initialFade: number
): RigSlot {
  const [gain, setGain] = createSignal(targetGain)
  const [fade, setFade] = createSignal(initialFade)
  return { id, rig, patchBay, initialGain, gain, setGain, fade, setFade }
}

function SoundtrackRoom(props: {
  rig: Rig
  sheets: readonly SongSheet[]
  target?: SongSheet | undefined
  tempoBars?: number | undefined
  transitionStyle?: DjTransitionStyle | undefined
  seed: Seed
  cue?: MusicCue | undefined
  moods?: Partial<Moods> | undefined
  dnaStrength: number
  mixEngineer: MixEngineer
  fade: number
  window: SongWindow
  onStepIndex: (index: number) => void
  onReady?: (() => void) | undefined
  onStatus?: ((status: SoundtrackStatus) => void) | undefined
  onKeyChange?: ((key: string) => void) | undefined
  onActivity?: ((midi: Parameters<PatchBay['play']>[0]) => void) | undefined
  onLiveRig?: ((rig: Rig, moods: SoundMoods) => void) | undefined
}): JSX.Element {
  const clock = useClock()
  const step = useStep()

  let nextSlotId = 1
  const initialSlot = makeRigSlot(
    nextSlotId,
    untrack(() => props.rig),
    createPatchBay(),
    1,
    1,
    0
  )
  const [slots, setSlots] = createSignal<readonly RigSlot[]>([initialSlot])
  const [activeSlotId, setActiveSlotId] = createSignal(initialSlot.id)
  let activeRig: Rig = initialSlot.rig
  let activePatchBay: PatchBay = initialSlot.patchBay
  const outgoingBays = new Set<PatchBay>()
  const cleanupTimers = new Map<number, number>()

  let activityListener = untrack(() => props.onActivity)
  createAudioEffect(
    () => props.onActivity,
    (fn) => {
      activityListener = fn
    }
  )

  const clearSlotTimers = () => {
    const ctx = Tone.getContext()
    for (const timer of cleanupTimers.values()) ctx.clearTimeout(timer)
    cleanupTimers.clear()
  }
  onCleanup(clearSlotTimers)

  const router = {
    play(midi: Parameters<PatchBay['play']>[0]) {
      activePatchBay.play(midi)
      if (midi.kind === 'off') {
        for (const bay of outgoingBays) bay.play(midi)
      }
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

  // Equal-power A/B rig crossfade when props.rig changes identity.
  createAudioEffect(
    () => props.rig,
    (nextRig) => {
      if (nextRig === activeRig) return
      activeRig = nextRig
      const fade = untrack(() => props.fade)
      const incomingBay = createPatchBay()
      const incomingId = ++nextSlotId

      if (fade <= 0) {
        clearSlotTimers()
        outgoingBays.clear()
        activePatchBay = incomingBay
        setActiveSlotId(incomingId)
        setSlots([makeRigSlot(incomingId, nextRig, incomingBay, 1, 1, 0)])
        return
      }

      const previous = untrack(slots)
      for (const slot of previous) {
        outgoingBays.add(slot.patchBay)
        slot.setFade(fade)
        slot.setGain(0)
      }
      activePatchBay = incomingBay
      setActiveSlotId(incomingId)

      const incoming = makeRigSlot(incomingId, nextRig, incomingBay, 0, 1, fade)
      setSlots([...previous, incoming])

      if (!Tone.getContext().isOffline) {
        for (const old of previous) {
          const existingTimer = cleanupTimers.get(old.id)
          if (existingTimer !== undefined) {
            Tone.getContext().clearTimeout(existingTimer)
          }
          const timer = Tone.getContext().setTimeout(() => {
            cleanupTimers.delete(old.id)
            outgoingBays.delete(old.patchBay)
            setSlots((current) => current.filter((item) => item.id !== old.id))
          }, fade + 0.05)
          cleanupTimers.set(old.id, timer)
        }
      }
    }
  )

  // Smooth exponential slewing for semantic `cue` changes across beat ticks
  // so cruise -> build -> peak never jumps instantaneously.
  const CUE_GLIDE_FACTOR = 0.25
  const slewCue = (
    current: Partial<Moods> | undefined,
    target: Partial<Moods> | undefined
  ): Partial<Moods> | undefined => {
    if (target === undefined) return undefined
    if (current === undefined) return target
    const glide = (from: number | undefined, to: number | undefined) => {
      if (to === undefined) return undefined
      if (from === undefined) return to
      return Math.abs(to - from) < 0.005
        ? to
        : from + (to - from) * CUE_GLIDE_FACTOR
    }
    const energy = glide(current.energy, target.energy)
    const brightness = glide(current.brightness, target.brightness)
    const space = glide(current.space, target.space)
    const density = glide(current.density, target.density)
    const tension = glide(current.tension, target.tension)
    return {
      ...(energy !== undefined && { energy }),
      ...(brightness !== undefined && { brightness }),
      ...(space !== undefined && { space }),
      ...(density !== undefined && { density }),
      ...(tension !== undefined && { tension }),
    }
  }

  let currentCueMoods: Partial<Moods> | undefined = untrack(() =>
    props.cue === undefined ? undefined : cueMoods(props.cue)
  )
  let latestMoods: Partial<Moods> | undefined = untrack(() => {
    const explicit = props.moods
    if (currentCueMoods === undefined) return explicit
    if (explicit === undefined) return currentCueMoods
    return { ...currentCueMoods, ...explicit }
  })
  createAudioEffect(
    () => ({ cue: props.cue, moods: props.moods }),
    ({ cue, moods }) => {
      const target = cue === undefined ? undefined : cueMoods(cue)
      currentCueMoods =
        target === undefined
          ? undefined
          : currentCueMoods === undefined
            ? target
            : currentCueMoods
      latestMoods =
        currentCueMoods === undefined
          ? moods
          : moods === undefined
            ? currentCueMoods
            : { ...currentCueMoods, ...moods }
    }
  )

  // Warm the first window immediately so the very first step has notes ready.
  const initial = untrack(() => props.window).advance(0, latestMoods)
  if (initial.changed) {
    sequencer.load(initial.clips, { loop: false, from: initial.from })
  }

  // Advance the rolling window as the clock ticks.
  let lastReportedBar = -1
  let lastReportedKey: string | undefined
  let pending: { sheet: string; switchBar: number } | undefined

  const emitKey = (bar: number) => {
    const { root, mode } = props.window.findKey(bar)
    const key = `${root} ${mode}`
    if (key === lastReportedKey) return
    lastReportedKey = key
    props.onKeyChange?.(key)
  }

  createAudioEffect(
    () => props.onKeyChange,
    (notify) => {
      if (notify === undefined) return
      const { root, mode } = untrack(() => props.window).findKey(
        Math.max(0, lastReportedBar)
      )
      const key = `${root} ${mode}`
      if (key === lastReportedKey) return
      lastReportedKey = key
      notify(key)
    }
  )

  const emitStatus = (bar: number) => {
    if (pending !== undefined && bar >= pending.switchBar) {
      pending = undefined
    }
    const activeSheet = props.window.findSheet(bar).name
    const plan = props.window.findPlan(bar)
    props.onStatus?.({
      bar,
      activeSheet,
      ...(plan !== undefined && { plan }),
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
        emitKey(bar)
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
      transitionStyle: props.transitionStyle,
    }),
    ({ sheets, target, tempoBars, transitionStyle }) => {
      if (sheets.length === 0) return
      const options =
        tempoBars === undefined && transitionStyle === undefined
          ? undefined
          : {
              ...(tempoBars !== undefined && { tempoBars }),
              ...(transitionStyle !== undefined && { transitionStyle }),
            }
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

  // Quantize mix-engineer updates to beat boundaries (every 4 sixteenth steps)
  // to cut Web Audio parameter churn 4x while keeping mood ramps & 8-bar sweeps smooth.
  const mixStep = createMemo(() => Math.floor(step() / 4) * 4)

  const slewedCueMoods = createMemo<Partial<Moods> | undefined>(() => {
    mixStep()
    const target = props.cue === undefined ? undefined : cueMoods(props.cue)
    currentCueMoods = slewCue(currentCueMoods, target)
    return currentCueMoods
  })

  const effectiveMoods = createMemo((): SoundMoods => {
    const sheetMoods = props.window.findMoods(mixStep() / STEPS_PER_BAR)
    const fromCue = slewedCueMoods()
    const override = props.moods
    return {
      energy: override?.energy ?? fromCue?.energy ?? sheetMoods.energy,
      brightness:
        override?.brightness ?? fromCue?.brightness ?? sheetMoods.brightness,
      space: override?.space ?? fromCue?.space ?? sheetMoods.space,
    }
  })

  const activeSheetName = createMemo(
    () => props.window.findSheet(Math.floor(step() / STEPS_PER_BAR)).name
  )

  let readyFired = false
  const handleReady = () => {
    if (readyFired) return
    readyFired = true
    props.onReady?.()
  }

  return (
    <For each={slots()}>
      {(slot) => {
        // Apply per-song Timbral DNA in-place from the actually playing sheet
        // so switching songs glides knobs smoothly without rebuilding RigConsole.
        const dnaRig = createMemo(() =>
          props.dnaStrength > 0
            ? mutateRig(
                slot.rig,
                `${activeSheetName()}:${props.seed}`,
                props.dnaStrength
              )
            : slot.rig
        )
        const mixedRig = createMemo(() =>
          props.mixEngineer(dnaRig(), {
            moods: effectiveMoods(),
            phrasePhase: phrasePhaseAt(mixStep()),
          })
        )
        createAudioEffect(
          () =>
            slot.id === activeSlotId()
              ? {
                  rig: mixedRig(),
                  moods: effectiveMoods(),
                  notify: props.onLiveRig,
                }
              : undefined,
          (entry) => {
            if (entry?.notify === undefined) return
            entry.notify(entry.rig, entry.moods)
          }
        )
        return (
          <SlotFader
            initialGain={slot.initialGain}
            gain={slot.gain()}
            fade={slot.fade()}
          >
            <RigConsole
              rig={mixedRig()}
              tempo={delayTempo()}
              patchBay={slot.patchBay}
              onReady={handleReady}
            />
          </SlotFader>
        )
      }}
    </For>
  )
}

function SoundtrackPlayer(props: {
  rig: Rig
  sheets: readonly SongSheet[]
  target?: SongSheet | undefined
  tempoBars?: number | undefined
  transitionStyle?: DjTransitionStyle | undefined
  library: Library
  seed: Seed
  playing: boolean
  volume: number
  cue?: MusicCue | undefined
  moods?: Partial<Moods> | undefined
  production: ResolvedProduction
  mixEngineer: MixEngineer
  ahead: number
  fade: number
  onReady?: (() => void) | undefined
  onStatus?: ((status: SoundtrackStatus) => void) | undefined
  onKeyChange?: ((key: string) => void) | undefined
  onActivity?: ((midi: Parameters<PatchBay['play']>[0]) => void) | undefined
  onLiveRig?: ((rig: Rig, moods: SoundMoods) => void) | undefined
  onHealthEvent?: ((event: AudioHealthEvent) => void) | undefined
}): JSX.Element {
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
  if (monitor !== undefined) {
    const offHealth = monitor.onEvent((event) => {
      healthListener?.(event)
    })
    onCleanup(() => {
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
    () => props.playing,
    (on) => {
      clearStopTimer()
      monitor?.setExpectingAudio(on)
      if (on) {
        monitor?.start()
        setClockPlaying(true)
        return
      }
      monitor?.stop()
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

  const initialProd = untrack(() => props.production)
  const songWindow = createSongWindow(
    untrack(() => props.sheets),
    untrack(() => props.library),
    untrack(() => props.seed),
    initialProd.humanize !== undefined ||
      initialProd.effects ||
      initialProd.breathe ||
      initialProd.interlock
      ? {
          ...(initialProd.humanize !== undefined && {
            humanize: initialProd.humanize,
          }),
          ...(initialProd.effects && { effects: true }),
          ...(initialProd.breathe && { breathe: true }),
          ...(initialProd.interlock && { interlock: true }),
        }
      : undefined
  )

  let optionsMounted = false
  createAudioEffect(
    () => ({
      humanize: props.production.humanize,
      effects: props.production.effects,
      breathe: props.production.breathe,
      interlock: props.production.interlock,
    }),
    (next) => {
      if (!optionsMounted) {
        optionsMounted = true
        return
      }
      songWindow.setOptions({
        humanize: next.humanize ?? { timing: 0, velocity: 0, swing: 0 },
        effects: next.effects,
        breathe: next.breathe,
        interlock: next.interlock,
      })
    }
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
          transitionStyle={props.transitionStyle}
          seed={props.seed}
          cue={props.cue}
          moods={props.moods}
          dnaStrength={props.production.timbreDna}
          mixEngineer={props.mixEngineer}
          fade={props.fade}
          window={songWindow}
          onStepIndex={(index) => {
            resumeStep = index + 1
          }}
          onReady={props.onReady}
          onStatus={props.onStatus}
          onKeyChange={props.onKeyChange}
          onActivity={props.onActivity}
          onLiveRig={props.onLiveRig}
        />
      </Clock>
    </OutputFader>
  )
}

/**
 * Live endless music player for games.
 *
 * Defaults to `production="studio"` (calibrated groove humanization, transition
 * risers/booms, arrangement breathing, structural interlocking, and in-place
 * per-song Timbral DNA). Supports semantic `cue` direction, live `moods`
 * overrides, pluggable `mixEngineer`, phrase-boundary sheet/style transitions,
 * equal-power A/B rig crossfading, and clean fades on `playing` toggle.
 */
export function Soundtrack(props: SoundtrackProps): JSX.Element {
  const resolvedLibrary = createMemo(
    () => props.library ?? props.pack?.library ?? EMPTY_LIBRARY
  )
  const playlist = createMemo(() =>
    resolvePlaylist(
      baseSheets(props.sheet, props.sheets, props.pack),
      props.targetSheet,
      props.style,
      resolvedLibrary()
    )
  )
  const hasSheets = createMemo(() => playlist().sheets.length > 0)
  const seed = createMemo(() => props.seed ?? playlist().sheets[0]?.seed ?? 0)
  const wantPlaying = createMemo(() => (props.playing ?? true) && hasSheets())
  const fade = createMemo(() => Math.max(0, props.fade ?? DEFAULT_FADE))
  const production = createMemo(() => resolveProduction(props.production))

  return (
    <Show when={hasSheets()}>
      <SoundtrackPlayer
        rig={props.rig}
        sheets={playlist().sheets}
        target={playlist().target}
        tempoBars={props.tempoBars}
        transitionStyle={props.transitionStyle}
        library={resolvedLibrary()}
        seed={seed()}
        playing={wantPlaying()}
        volume={props.volume ?? 0}
        cue={props.cue}
        moods={props.moods}
        production={production()}
        mixEngineer={props.mixEngineer ?? defaultMixEngineer}
        ahead={props.ahead ?? DEFAULT_AHEAD}
        fade={fade()}
        onReady={props.onReady}
        onStatus={props.onStatus}
        onKeyChange={props.onKeyChange}
        onActivity={props.onActivity}
        onLiveRig={props.onLiveRig}
        onHealthEvent={props.onHealthEvent}
      />
    </Show>
  )
}
