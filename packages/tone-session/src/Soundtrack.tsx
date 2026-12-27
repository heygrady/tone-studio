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
  type HumanizeOptions,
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
import { RigConsole } from './RigConsole.js'
import type { Rig, SoundMoods } from './session.js'
import { createSongWindow, type SongWindow } from './songWindow.js'
import { mutateRig } from './timbreDna.js'

/** Default lookahead for Soundtrack's own clock, in seconds. */
const DEFAULT_AHEAD = 0.3
/** Default fade time for playing toggle, in seconds. */
const DEFAULT_FADE = 0.25
/** Glide time when changing volume while already playing, in seconds. */
const VOLUME_GLIDE = 0.05

/** Calibrated studio groove humanization defaults. */
export const STUDIO_HUMANIZE: Readonly<HumanizeOptions> = {
  timing: 0.025,
  velocity: 0.06,
  swing: 0,
}

/** Fine-grained production pipeline toggles for `<Soundtrack>`. */
export interface ProductionOptions {
  /** Groove humanization (`true` uses `STUDIO_HUMANIZE`, `false` disables). */
  readonly humanize?: boolean | HumanizeOptions | undefined
  /** Automated transition risers, swells, and sub-boom drop impacts. */
  readonly effects?: boolean | undefined
  /** Arrangement breathing (lead/arp conversation and 2-beat pocket drops). */
  readonly breathe?: boolean | undefined
  /** Structural interlocking (melody-aware voicing, lead-arp hocket, kick-locked bass). */
  readonly interlock?: boolean | undefined
  /** Per-song deterministic Timbral DNA strength (`true` = 1, `false` = 0, or `0..1`). */
  readonly timbreDna?: boolean | number | undefined
}

/**
 * High-level production preset or custom pipeline overrides for `<Soundtrack>`.
 * - `'studio'` (default): full calibrated studio pipeline (`effects`, `breathe`,
 *   `interlock`, `timbreDna`, and subtle `humanize`).
 * - `'raw'`: disables all production layers for raw score/note auditioning.
 */
export type ProductionMode = 'studio' | 'raw' | ProductionOptions

/** Resolved numeric/boolean production settings consumed internally. */
export interface ResolvedProduction {
  readonly humanize: HumanizeOptions | undefined
  readonly effects: boolean
  readonly breathe: boolean
  readonly interlock: boolean
  readonly timbreDna: number
}

const RAW_PRODUCTION: ResolvedProduction = {
  humanize: undefined,
  effects: false,
  breathe: false,
  interlock: false,
  timbreDna: 0,
}

/** Calibrated studio production defaults. */
export const STUDIO_PRODUCTION: ResolvedProduction = {
  humanize: STUDIO_HUMANIZE,
  effects: true,
  breathe: true,
  interlock: true,
  timbreDna: 1,
}

const normalizeDna = (value: boolean | number | undefined): number => {
  if (value === undefined || value === false) return 0
  if (value === true) return 1
  return Math.min(1, Math.max(0, value))
}

const normalizeHumanize = (
  value: boolean | HumanizeOptions | undefined
): HumanizeOptions | undefined => {
  if (value === undefined || value === false) return undefined
  if (value === true) return STUDIO_HUMANIZE
  return value
}

/** Resolve `production` preset plus optional fine-grained prop overrides. */
export function resolveProduction(
  production: ProductionMode | undefined,
  overrides: ProductionOptions = {}
): ResolvedProduction {
  const base: ResolvedProduction =
    production === 'raw'
      ? RAW_PRODUCTION
      : production === 'studio' || production === undefined
        ? STUDIO_PRODUCTION
        : {
            humanize:
              production.humanize === undefined
                ? STUDIO_PRODUCTION.humanize
                : normalizeHumanize(production.humanize),
            effects: production.effects ?? STUDIO_PRODUCTION.effects,
            breathe: production.breathe ?? STUDIO_PRODUCTION.breathe,
            interlock: production.interlock ?? STUDIO_PRODUCTION.interlock,
            timbreDna:
              production.timbreDna === undefined
                ? STUDIO_PRODUCTION.timbreDna
                : normalizeDna(production.timbreDna),
          }

  return {
    humanize:
      overrides.humanize === undefined
        ? base.humanize
        : normalizeHumanize(overrides.humanize),
    effects: overrides.effects ?? base.effects,
    breathe: overrides.breathe ?? base.breathe,
    interlock: overrides.interlock ?? base.interlock,
    timbreDna:
      overrides.timbreDna === undefined
        ? base.timbreDna
        : normalizeDna(overrides.timbreDna),
  }
}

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
  /** Optional override for deterministic groove humanization. */
  humanize?: boolean | HumanizeOptions | undefined
  /** Optional override for automated transition risers, swells, and drop impacts. */
  effects?: boolean | undefined
  /** Optional override for arrangement breathing (lead/arp conversation & pocket drops). */
  breathe?: boolean | undefined
  /** Optional override for structural multi-part interlocking. */
  interlock?: boolean | undefined
  /** Optional override for in-place per-song Timbral DNA (`true`, `false`, or `0..1`). */
  timbreDna?: boolean | number | undefined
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
  seed: Seed
  moods?: Partial<Moods> | undefined
  dnaStrength: number
  mixEngineer: MixEngineer
  fade: number
  window: SongWindow
  onStepIndex: (index: number) => void
  onReady?: (() => void) | undefined
  onStatus?: ((status: SoundtrackStatus) => void) | undefined
  onKeyChange?: ((key: string) => void) | undefined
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
  let activeRig: Rig = initialSlot.rig
  let activePatchBay: PatchBay = initialSlot.patchBay
  const outgoingBays = new Set<PatchBay>()
  const cleanupTimers = new Map<number, number>()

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

  const effectiveMoods = createMemo((): SoundMoods => {
    const sheetMoods = props.window.findMoods(step() / STEPS_PER_BAR)
    const override = props.moods
    return {
      energy: override?.energy ?? sheetMoods.energy,
      brightness: override?.brightness ?? sheetMoods.brightness,
      space: override?.space ?? sheetMoods.space,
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
            phrasePhase: phrasePhaseAt(step()),
          })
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
  library: Library
  seed: Seed
  playing: boolean
  volume: number
  moods?: Partial<Moods> | undefined
  production: ResolvedProduction
  mixEngineer: MixEngineer
  ahead: number
  fade: number
  onReady?: (() => void) | undefined
  onStatus?: ((status: SoundtrackStatus) => void) | undefined
  onKeyChange?: ((key: string) => void) | undefined
}): JSX.Element {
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
          seed={props.seed}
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
  const production = createMemo(() =>
    resolveProduction(props.production, {
      humanize: props.humanize,
      effects: props.effects,
      breathe: props.breathe,
      interlock: props.interlock,
      timbreDna: props.timbreDna,
    })
  )
  const mergedMoods = createMemo<Partial<Moods> | undefined>(() => {
    const fromCue = props.cue === undefined ? undefined : cueMoods(props.cue)
    const explicit = props.moods
    if (fromCue === undefined) return explicit
    if (explicit === undefined) return fromCue
    return { ...fromCue, ...explicit }
  })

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
        moods={mergedMoods()}
        production={production()}
        mixEngineer={props.mixEngineer ?? defaultMixEngineer}
        ahead={props.ahead ?? DEFAULT_AHEAD}
        fade={fade()}
        onReady={props.onReady}
        onStatus={props.onStatus}
        onKeyChange={props.onKeyChange}
      />
    </Show>
  )
}
