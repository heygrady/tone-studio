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
import { STEPS_PER_BAR } from '@heygrady/tone-midi'
import {
  computeDeckTransition,
  type DeckState,
  DEFAULT_DECK_STATE,
} from '@heygrady/tone-mixer'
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
import { createMemo, createSignal, onCleanup, Show, untrack } from 'solid-js'
import * as Tone from 'tone'
import { cueMoods, type MusicCue } from './director.js'
import {
  defaultMixEngineer,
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
  type ProductionMode,
  type ResolvedProduction,
  resolveProduction,
} from './production.js'
import { RigConsole, type SynthInstrumentFactory } from './RigConsole.js'
import type { Rig, SoundMoods } from './session.js'
import { createSongWindow, type SongWindow } from './songWindow.js'
import { mutateRig } from './timbreDna.js'

export {
  type DjController,
  DjSoundtrack,
  type DjSoundtrackProps,
} from './DjSoundtrack.js'
export {
  type DeckSlotAssignment,
  DualDeckSlot,
  type DualDeckSlotProps,
} from './DualDeckSlot.js'
export {
  DualDeckSoundtrack,
  type DualDeckSoundtrackProps,
} from './DualDeckSoundtrack.js'
export {
  backbeatDelayForStyle,
  chordStrumForStyle,
  grooveForStyle,
  type ProductionMode,
  type ProductionOptions,
  type ResolvedProduction,
  resolveProduction,
  STUDIO_HUMANIZE,
  STUDIO_PRODUCTION,
} from './production.js'
export type { SynthInstrumentFactory } from './RigConsole.js'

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
  /** Exact audio-context timestamp (seconds) when this bar begins sounding. */
  at?: number | undefined
  activeSheet: string
  pendingSheet?: string | undefined
  switchBar?: number | undefined
  plan?: BarInspection | undefined
  spotlight?: MixSpotlight | undefined
}

/** Resolve explicit 4-tier mood precedence (`base < cue < explicit`), ignoring undefined fields. */
function mergeMoodTiers(
  base: Partial<Moods> | undefined,
  fromCue: Partial<Moods> | undefined,
  explicit: Partial<Moods> | undefined
): Partial<Moods> | undefined {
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
   * Optional base/journey moods merged above `sheetMoods` and strictly beneath
   * `cue` and explicit `moods` (`sheetMoods < baseMoods < cue < moods`).
   */
  baseMoods?: Partial<Moods> | undefined
  /**
   * Semantic game-state cue (`'calm' | 'cruise' | 'build' | 'peak' | 'breather' | 'tension'`).
   * Merged above `baseMoods` and beneath explicit `moods` overrides.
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
  /** Optional set of muted musical roles (`drums`, `bass`, `chords`, `arp`, `lead`, `effects`). */
  mutedParts?: ReadonlySet<string> | undefined
  /** Optional soloed musical role (wired natively via `<Channel solo>` across parts & layers). */
  soloPart?: string | null | undefined
  /**
   * Optional factory to swap in custom synth `Instrument` implementations (e.g.
   * Rust/WASM `AudioWorklet` synths) for matching profiles.
   */
  synthFactory?: SynthInstrumentFactory | undefined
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
  /**
   * Optional periodic + event-driven snapshot callback from the built-in
   * `AudioMonitor`, eliminating host polling of `window.__toneAudioMonitor`.
   */
  onHealthSnapshot?: ((snapshot: AudioHealthSnapshot) => void) | undefined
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

function SoundtrackRoom(props: {
  rig: Rig
  sheets: readonly SongSheet[]
  target?: SongSheet | undefined
  tempoBars?: number | undefined
  transitionStyle?: DjTransitionStyle | undefined
  seed: Seed
  baseMoods?: Partial<Moods> | undefined
  cue?: MusicCue | undefined
  moods?: Partial<Moods> | undefined
  dnaStrength: number
  mixEngineer: MixEngineer
  mutedParts?: ReadonlySet<string> | undefined
  soloPart?: string | null | undefined
  synthFactory?: SynthInstrumentFactory | undefined
  humanizeEnabled: boolean
  autoGroove: boolean
  styleOverride?: string | undefined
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

  // Permanent PatchBay & Console: rigs swap reactively in-place without
  // tearing down Master, Compressor, Reverb, Delay, or unchanged channels.
  const patchBay = createPatchBay()

  let activityListener = untrack(() => props.onActivity)
  createAudioEffect(
    () => props.onActivity,
    (fn) => {
      activityListener = fn
    }
  )

  const router = {
    play(midi: Parameters<PatchBay['play']>[0]) {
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
  let latestMoods: Partial<Moods> | undefined = untrack(() =>
    mergeMoodTiers(props.baseMoods, currentCueMoods, props.moods)
  )
  createAudioEffect(
    () => ({
      baseMoods: props.baseMoods,
      cue: props.cue,
      moods: props.moods,
    }),
    ({ baseMoods, cue, moods }) => {
      const target = cue === undefined ? undefined : cueMoods(cue)
      currentCueMoods =
        target === undefined
          ? undefined
          : currentCueMoods === undefined
            ? target
            : currentCueMoods
      latestMoods = mergeMoodTiers(baseMoods, currentCueMoods, moods)
    }
  )

  const resolveFeelAt = (bar: number) => {
    if (!props.humanizeEnabled) {
      return { backbeatDelayMs: 0, chordStrumMs: 0, style: undefined }
    }
    const sheet = props.window.findSheet(bar)
    const style = props.styleOverride ?? sheet.style
    return {
      backbeatDelayMs: backbeatDelayForStyle(style, sheet.tempo),
      chordStrumMs: chordStrumForStyle(style),
      style,
    }
  }

  let lastGrooveStyle = untrack(() => resolveFeelAt(0).style)

  // Warm the first window immediately so the very first step has notes ready.
  const initial = untrack(() => props.window).advance(0, latestMoods)
  if (initial.changed) {
    const initialFeel = untrack(() => resolveFeelAt(initial.from))
    sequencer.load(initial.clips, {
      loop: false,
      from: initial.from,
      backbeatDelayMs: initialFeel.backbeatDelayMs,
      chordStrumMs: initialFeel.chordStrumMs,
    })
  }

  // Advance the rolling window as the clock ticks.
  let lastReportedBar = -1
  let lastReportedKey: string | undefined
  let pending:
    | { sheet: string; switchBar: number; style: DjTransitionStyle }
    | undefined
  let releasing:
    | { style: DjTransitionStyle; releaseStartBar: number }
    | undefined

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

  const emitStatus = (bar: number, at?: number) => {
    if (pending !== undefined && bar >= pending.switchBar) {
      if (pending.style !== 'riser-drop') {
        releasing = {
          style: pending.style,
          releaseStartBar: pending.switchBar,
        }
      }
      pending = undefined
    }
    if (releasing !== undefined && bar >= releasing.releaseStartBar + 1) {
      releasing = undefined
    }
    const activeSheet = props.window.findSheet(bar).name
    const plan = props.window.findPlan(bar)
    const spotlight = spotlightFromPlan(plan)
    props.onStatus?.({
      bar,
      ...(at !== undefined && { at }),
      activeSheet,
      ...(plan !== undefined && { plan }),
      ...(spotlight !== undefined && { spotlight }),
      ...(pending !== undefined && {
        pendingSheet: pending.sheet,
        switchBar: pending.switchBar,
      }),
    })
  }

  const leave = clock.listen({
    onStep({ index, at }) {
      props.onStepIndex(index)
      const bar = Math.floor(index / STEPS_PER_BAR)
      const feel = resolveFeelAt(bar)
      if (props.autoGroove && feel.style !== lastGrooveStyle) {
        lastGrooveStyle = feel.style
        props.window.setOptions({ humanize: grooveForStyle(feel.style) })
      }
      const update = props.window.advance(index, latestMoods)
      if (update.changed) {
        sequencer.load(update.clips, {
          loop: false,
          from: update.from,
          backbeatDelayMs: feel.backbeatDelayMs,
          chordStrumMs: feel.chordStrumMs,
        })
      }
      if (bar !== lastReportedBar) {
        lastReportedBar = bar
        emitKey(bar)
        emitStatus(bar, at)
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
        pending = {
          sheet: target.name,
          switchBar,
          style: transitionStyle ?? 'riser-drop',
        }
        emitStatus(Math.max(0, lastReportedBar))
        return
      }
      if (!sameSheets(sheets, activeSheets)) {
        activeSheets = sheets
        activeTarget = target
        const switchBar = props.window.setSheets(sheets, options)
        const nextName = sheets[0]?.name
        if (nextName !== undefined) {
          pending = {
            sheet: nextName,
            switchBar,
            style: transitionStyle ?? 'riser-drop',
          }
          emitStatus(Math.max(0, lastReportedBar))
        }
      }
    }
  )

  // Lock delay sync to the active track's target tempo and duck delay return +
  // feedback briefly (~120ms) before retiming so Track A's ringing tail never pitch-warps.
  const [delayTempo, setDelayTempo] = createSignal(
    untrack(() => props.window.findSheet(0).tempo)
  )
  const [delayDuck, setDelayDuck] = createSignal(false)
  let lastDelaySheet = untrack(() => props.window.findSheet(0).name)
  let delayRetimeTimer: number | undefined
  let delayReleaseTimer: number | undefined
  const clearDelayTimers = () => {
    if (delayRetimeTimer !== undefined) {
      Tone.getContext().clearTimeout(delayRetimeTimer)
      delayRetimeTimer = undefined
    }
    if (delayReleaseTimer !== undefined) {
      Tone.getContext().clearTimeout(delayReleaseTimer)
      delayReleaseTimer = undefined
    }
  }
  onCleanup(clearDelayTimers)
  createAudioEffect(
    () => props.window.findSheet(Math.floor(step() / STEPS_PER_BAR)),
    (sheet) => {
      if (sheet.name === lastDelaySheet) return
      lastDelaySheet = sheet.name
      if (sheet.tempo === untrack(delayTempo)) return
      clearDelayTimers()
      if (Tone.getContext().isOffline) {
        setDelayTempo(sheet.tempo)
        return
      }
      setDelayDuck(true)
      delayRetimeTimer = Tone.getContext().setTimeout(() => {
        delayRetimeTimer = undefined
        setDelayTempo(sheet.tempo)
        delayReleaseTimer = Tone.getContext().setTimeout(() => {
          delayReleaseTimer = undefined
          setDelayDuck(false)
        }, 0.04)
      }, 0.12)
    }
  )

  // Quantize mix-engineer updates to beat boundaries (every 4 sixteenth steps)
  // to cut Web Audio parameter churn 4x while keeping mood ramps & 8-bar sweeps smooth.
  const mixStep = createMemo(() => Math.floor(step() / 4) * 4)
  const currentBar = createMemo(() => Math.floor(step() / STEPS_PER_BAR))

  const slewedCueMoods = createMemo<Partial<Moods> | undefined>(() => {
    mixStep()
    const target = props.cue === undefined ? undefined : cueMoods(props.cue)
    currentCueMoods = slewCue(currentCueMoods, target)
    // Keep latestMoods synchronized with slewed cue values so cue-only callers
    // feed live density/tension/energy into upcoming phrase composition.
    latestMoods = mergeMoodTiers(props.baseMoods, currentCueMoods, props.moods)
    return currentCueMoods
  })

  const effectiveMoods = createMemo(
    (): SoundMoods => {
      const sheetMoods = props.window.findMoods(mixStep() / STEPS_PER_BAR)
      const base = props.baseMoods
      const fromCue = slewedCueMoods()
      const override = props.moods
      return {
        energy:
          override?.energy ??
          fromCue?.energy ??
          base?.energy ??
          sheetMoods.energy,
        brightness:
          override?.brightness ??
          fromCue?.brightness ??
          base?.brightness ??
          sheetMoods.brightness,
        space:
          override?.space ?? fromCue?.space ?? base?.space ?? sheetMoods.space,
      }
    },
    {
      equals: (a, b) =>
        a.energy === b.energy &&
        a.brightness === b.brightness &&
        a.space === b.space,
    }
  )

  const activeIdentity = createMemo(
    () => ({
      sheetName: props.window.findSheet(currentBar()).name,
      seed: props.seed,
      rig: props.rig,
    }),
    {
      equals: (a, b) =>
        a.sheetName === b.sheetName && a.seed === b.seed && a.rig === b.rig,
    }
  )

  const activeTonic = createMemo(
    () => tonicSubHzFromKey(props.window.findKey(currentBar()).root),
    { equals: (a, b) => a.rootMidi === b.rootMidi }
  )

  let readyFired = false
  const handleReady = () => {
    if (readyFired) return
    readyFired = true
    props.onReady?.()
  }

  // Apply per-song Timbral DNA in-place from a single atomic identity tuple
  // so switching songs/rigs/seeds glides knobs smoothly with zero mismatched frames.
  const dnaRig = createMemo(() => {
    const { sheetName, seed, rig } = activeIdentity()
    return props.dnaStrength > 0
      ? mutateRig(rig, `${sheetName}:${seed}`, props.dnaStrength)
      : rig
  })
  const mixedRig = createMemo(() => {
    const currentStep = mixStep()
    const bar = currentStep / STEPS_PER_BAR
    const activePending = pending
    const activeReleasing = releasing
    const style = props.transitionStyle ?? activePending?.style ?? 'riser-drop'
    let transition:
      | { readonly style: DjTransitionStyle; readonly progress: number }
      | undefined
    if (activePending !== undefined && bar >= activePending.switchBar - 4) {
      transition = {
        style,
        progress: Math.max(
          0,
          Math.min(1, (bar - (activePending.switchBar - 4)) / 4)
        ),
      }
    } else if (
      activeReleasing !== undefined &&
      bar >= activeReleasing.releaseStartBar &&
      bar < activeReleasing.releaseStartBar + 0.25
    ) {
      // Smooth 1-beat release of filter-wash / ambient-bridge / bass-swap after cutover.
      const releaseProgress = 1 - (bar - activeReleasing.releaseStartBar) / 0.25
      transition = {
        style: activeReleasing.style,
        progress: Math.max(0, Math.min(1, releaseProgress)),
      }
    }
    const barIndex = Math.floor(bar)
    const plan = props.window.findPlan(barIndex)
    return resolveBarMixState(dnaRig(), {
      moods: effectiveMoods(),
      step: currentStep,
      plan,
      tonicRoot: props.window.findKey(barIndex).root,
      ...(transition !== undefined && { transition }),
      mixEngineer: props.mixEngineer,
    }).rig
  })

  // Drive Pioneer DJM-style 3-band Linkwitz-Riley kill EQ & bipolar Color FX
  // across track-to-track transition windows with zero reverb duplication.
  let seenDeckTransition = false
  const deckState = createMemo<DeckState | undefined>(() => {
    const bar = mixStep() / STEPS_PER_BAR
    const activePending = pending
    const activeReleasing = releasing
    if (activePending !== undefined && bar >= activePending.switchBar - 4) {
      seenDeckTransition = true
      const style = props.transitionStyle ?? activePending.style
      const progress = Math.max(
        0,
        Math.min(1, (bar - (activePending.switchBar - 4)) / 4)
      )
      const { deckA } = computeDeckTransition(style, progress * 0.5)
      return {
        ...deckA,
        gain: Math.max(0.45, deckA.gain),
      }
    }
    if (
      activeReleasing !== undefined &&
      bar >= activeReleasing.releaseStartBar &&
      bar < activeReleasing.releaseStartBar + 1
    ) {
      seenDeckTransition = true
      const inProgress = Math.max(
        0,
        Math.min(1, bar - activeReleasing.releaseStartBar)
      )
      const { deckB } = computeDeckTransition(
        activeReleasing.style,
        0.5 + inProgress * 0.5
      )
      return {
        ...deckB,
        gain: Math.max(0.55, deckB.gain),
      }
    }
    return seenDeckTransition ? DEFAULT_DECK_STATE : undefined
  })

  createAudioEffect(
    () => ({
      rig: mixedRig(),
      moods: effectiveMoods(),
      notify: props.onLiveRig,
    }),
    (entry) => {
      if (entry.notify === undefined) return
      entry.notify(entry.rig, entry.moods)
    }
  )

  return (
    <RigConsole
      rig={mixedRig()}
      tempo={delayTempo()}
      delayDuck={delayDuck()}
      rootMidi={activeTonic().rootMidi}
      patchBay={patchBay}
      mutedParts={props.mutedParts}
      soloPart={props.soloPart}
      synthFactory={props.synthFactory}
      deckState={deckState()}
      onReady={handleReady}
    />
  )
}

function SoundtrackPlayer(props: {
  rig: Rig
  sheets: readonly SongSheet[]
  target?: SongSheet | undefined
  tempoBars?: number | undefined
  transitionStyle?: DjTransitionStyle | undefined
  styleOverride?: string | undefined
  autoGroove: boolean
  library: Library
  seed: Seed
  playing: boolean
  volume: number
  baseMoods?: Partial<Moods> | undefined
  cue?: MusicCue | undefined
  moods?: Partial<Moods> | undefined
  production: ResolvedProduction
  mixEngineer: MixEngineer
  ahead: number
  fade: number
  mutedParts?: ReadonlySet<string> | undefined
  soloPart?: string | null | undefined
  synthFactory?: SynthInstrumentFactory | undefined
  onReady?: (() => void) | undefined
  onStatus?: ((status: SoundtrackStatus) => void) | undefined
  onKeyChange?: ((key: string) => void) | undefined
  onActivity?: ((midi: Parameters<PatchBay['play']>[0]) => void) | undefined
  onLiveRig?: ((rig: Rig, moods: SoundMoods) => void) | undefined
  onHealthEvent?: ((event: AudioHealthEvent) => void) | undefined
  onHealthSnapshot?: ((snapshot: AudioHealthSnapshot) => void) | undefined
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
  const initialHumanize = untrack(() =>
    props.autoGroove
      ? grooveForStyle(props.styleOverride ?? props.sheets[0]?.style)
      : initialProd.humanize
  )
  const songWindow = createSongWindow(
    untrack(() => props.sheets),
    untrack(() => props.library),
    untrack(() => props.seed),
    initialHumanize !== undefined ||
      initialProd.effects ||
      initialProd.breathe ||
      initialProd.interlock
      ? {
          ...(initialHumanize !== undefined && {
            humanize: initialHumanize,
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
        startAt={() => resumeStep}
        ahead={props.ahead}
      >
        <SoundtrackRoom
          rig={props.rig}
          sheets={props.sheets}
          target={props.target}
          tempoBars={props.tempoBars}
          transitionStyle={props.transitionStyle}
          seed={props.seed}
          baseMoods={props.baseMoods}
          cue={props.cue}
          moods={props.moods}
          dnaStrength={props.production.timbreDna}
          mixEngineer={props.mixEngineer}
          mutedParts={props.mutedParts}
          soloPart={props.soloPart}
          synthFactory={props.synthFactory}
          humanizeEnabled={props.production.humanize !== undefined}
          autoGroove={props.autoGroove}
          styleOverride={props.styleOverride}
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
  const production = createMemo(() => {
    const resolved = resolveProduction(props.production)
    if (props.production === undefined || props.production === 'studio') {
      const styleName =
        typeof props.style === 'string' ? props.style : undefined
      return styleName === undefined
        ? resolved
        : { ...resolved, humanize: grooveForStyle(styleName) }
    }
    return resolved
  })

  return (
    <Show when={hasSheets()}>
      <SoundtrackPlayer
        rig={props.rig}
        sheets={playlist().sheets}
        target={playlist().target}
        tempoBars={props.tempoBars}
        transitionStyle={props.transitionStyle}
        styleOverride={
          typeof props.style === 'string' ? props.style : undefined
        }
        autoGroove={
          props.production === undefined || props.production === 'studio'
        }
        library={resolvedLibrary()}
        seed={seed()}
        playing={wantPlaying()}
        volume={props.volume ?? 0}
        baseMoods={props.baseMoods}
        cue={props.cue}
        moods={props.moods}
        production={production()}
        mixEngineer={props.mixEngineer ?? defaultMixEngineer}
        ahead={props.ahead ?? DEFAULT_AHEAD}
        fade={fade()}
        mutedParts={props.mutedParts}
        soloPart={props.soloPart}
        synthFactory={props.synthFactory}
        onReady={props.onReady}
        onStatus={props.onStatus}
        onKeyChange={props.onKeyChange}
        onActivity={props.onActivity}
        onLiveRig={props.onLiveRig}
        onHealthEvent={props.onHealthEvent}
        onHealthSnapshot={props.onHealthSnapshot}
      />
    </Show>
  )
}
