import type { AudioHealthEvent, AudioHealthSnapshot } from '@heygrady/tone-core'
import type { Midi } from '@heygrady/tone-midi'
import type {
  DjTransitionStyle,
  GenrePack,
  Moods,
  Seed,
} from '@heygrady/tone-song'
import { outrunPack } from '@heygrady/tone-song/packs'
import type { JSX } from '@solidjs/web'
import { createEffect, createMemo, createSignal, untrack } from 'solid-js'
import type { MusicCue } from './director.js'
import {
  createDj,
  createTelemetryEvent,
  type DjRigId,
  type DjSnapshot,
  type DjStationId,
  type DjTelemetryEvent,
} from './dj/index.js'
import type { MixEngineer } from './mixEngineer.js'
import type { ProductionMode } from './production.js'
import type { SynthInstrumentFactory } from './RigConsole.js'
import { getRigById } from './rigs/index.js'
import type { Rig, SoundMoods } from './session.js'
import { Soundtrack, type SoundtrackStatus } from './Soundtrack.js'

/** Imperative controller handle exposed by `<DjSoundtrack onController={...} />`. */
export interface DjController {
  readonly snapshot: () => DjSnapshot
  readonly targetMoods: () => Partial<Moods>
  readonly skipNext: () => DjSnapshot
  readonly setStation: (id: DjStationId) => DjSnapshot
  readonly setAutoRotate: (enabled: boolean, everyTracks?: number) => DjSnapshot
  readonly setBarsPerTrack: (bars: number) => DjSnapshot
  readonly recordTelemetry: (
    options: Parameters<typeof createTelemetryEvent>[1]
  ) => DjTelemetryEvent
}

export interface DjSoundtrackProps {
  /** Active DJ radio station. Switching triggers a smooth phrase-boundary handoff. */
  readonly station: DjStationId
  /** Base deterministic seed for the infinite track sequence. */
  readonly seed?: Seed | undefined
  /** Initial 1-based track index to advance to on mount (for URL/HMR restore). Default `1`. */
  readonly initialTrack?: number | undefined
  /** Optional auto-rotate station policy. */
  readonly autoRotate?:
    | boolean
    | {
        readonly enabled: boolean
        readonly everyTracks?: number | undefined
      }
    | undefined
  /** Optional genre pack supplying pattern library. Defaults to `outrunPack`. */
  readonly pack?: GenrePack | undefined
  /** Bars to play per track before automatic handoff to Deck B. Default `48`. */
  readonly barsPerTrack?: number | undefined
  /**
   * When `true`, deterministically vary each track's length across phrase-locked
   * buckets (`32`, `40`, `48`, `56`, `64` bars) weighted by journey energy. Default `false`.
   */
  readonly variableTrackLength?: boolean | undefined
  /** Whether music is playing. Default `true`. */
  readonly playing?: boolean | undefined
  /** Output volume in dB. Default `0`. */
  readonly volume?: number | undefined
  /** Fade duration in seconds. Default `1.5`. */
  readonly fade?: number | undefined
  /** Tempo glide duration in bars across track handoffs. Default `8`. */
  readonly tempoBars?: number | undefined
  /** Optional transition choreography override (`'riser-drop' | 'bass-swap' | 'filter-wash' | 'ambient-bridge'`). */
  readonly transitionStyle?: DjTransitionStyle | undefined
  /** Semantic game-state cue (`'calm' | 'cruise' | 'build' | 'peak' | 'breather' | 'tension'`). */
  readonly cue?: MusicCue | undefined
  /** Live mood overrides merged strictly above `cue` and DJ journey `baseMoods`. */
  readonly moods?: Partial<Moods> | undefined
  /** Production pipeline mode. Default `'studio'`. */
  readonly production?: ProductionMode | undefined
  /** Optional pluggable mix engineer. */
  readonly mixEngineer?: MixEngineer | undefined
  /** Optional set of muted musical roles (`drums`, `bass`, `chords`, `arp`, `lead`, `effects`). */
  readonly mutedParts?: ReadonlySet<string> | undefined
  /** Optional soloed musical role (wired natively via `<Channel solo>` across parts & layers). */
  readonly soloPart?: string | null | undefined
  /** Optional custom synth factory (e.g. WASM `AudioWorklet`). */
  readonly synthFactory?: SynthInstrumentFactory | undefined
  /** Optional imperative controller handle for studio/app transport UIs. */
  readonly onController?: ((controller: DjController) => void) | undefined
  /** Called whenever the DJ snapshot advances or switches stations. */
  readonly onSnapshot?: ((snapshot: DjSnapshot) => void) | undefined
  /** Called on every `SoundtrackStatus` tick after DJ bar handling. */
  readonly onStatus?: ((status: SoundtrackStatus) => void) | undefined
  /** Called on mount and whenever the active musical key changes. */
  readonly onKeyChange?: ((key: string) => void) | undefined
  /** Called with routed MIDI events for live visualizers. */
  readonly onActivity?: ((midi: Midi) => void) | undefined
  /** Called with live mixed rig and moods on each step. */
  readonly onLiveRig?: ((rig: Rig, moods: SoundMoods) => void) | undefined
  /** Called when the audio health watchdog emits an event. */
  readonly onHealthEvent?: ((event: AudioHealthEvent) => void) | undefined
  /** Called periodically and on health events with the latest `AudioHealthSnapshot`. */
  readonly onHealthSnapshot?:
    | ((snapshot: AudioHealthSnapshot) => void)
    | undefined
}

interface ActiveTrackIdentity {
  readonly sheetName: string
  readonly rigId: DjRigId
  readonly seed: Seed
  readonly transitionStyle: DjTransitionStyle
}

type PendingHandoffCapable = DjSnapshot & {
  readonly pendingHandoff?:
    | {
        readonly switchBar: number
        readonly target: DjSnapshot['current']
      }
    | undefined
}

type CommitCapableDj = ReturnType<typeof createDj> & {
  readonly commitHandoff?: ((bar: number) => boolean) | undefined
}
export function DjSoundtrack(props: DjSoundtrackProps): JSX.Element {
  const initialStation = untrack(() => props.station)
  const initialSeed = untrack(() => props.seed ?? 'dj-session')
  const initialBars = untrack(() => props.barsPerTrack ?? 48)
  const initialVariableLength = untrack(
    () => props.variableTrackLength === true
  )
  const initialTrack = untrack(() => Math.max(1, props.initialTrack ?? 1))
  const initialAutoRotate = untrack(() => {
    const raw = props.autoRotate
    if (raw === undefined) return undefined
    return typeof raw === 'boolean' ? { enabled: raw } : raw
  })

  const dj = createDj({
    station: initialStation,
    seed: initialSeed,
    barsPerTrack: initialBars,
    ...(initialVariableLength ? { variableTrackLength: true } : {}),
    // Keep autoRotate disabled during fast-forward so URL replays with
    // initialTrack > everyTracks always land on the exact requested station.
    ...(initialAutoRotate !== undefined && {
      autoRotate:
        initialTrack > 1
          ? {
              enabled: false,
              ...(initialAutoRotate.everyTracks !== undefined && {
                everyTracks: initialAutoRotate.everyTracks,
              }),
            }
          : initialAutoRotate,
    }),
  })
  for (let i = 1; i < initialTrack; i++) {
    dj.skipNext()
  }
  if (initialTrack > 1 && initialAutoRotate?.enabled === true) {
    dj.setAutoRotate(true, initialAutoRotate.everyTracks)
  }

  const initialSnap = dj.snapshot()
  const [snap, setSnap] = createSignal<DjSnapshot>(initialSnap)
  const [activeTrack, setActiveTrack] = createSignal<ActiveTrackIdentity>({
    sheetName: initialSnap.current.sheet.name,
    rigId: initialSnap.current.rigId,
    seed: initialSnap.current.seed,
    transitionStyle: initialSnap.current.transitionStyle,
  })

  let activeStation: DjStationId = initialStation
  let lastHandledBar = -1

  const emitSnap = (next: DjSnapshot): DjSnapshot => {
    setSnap(next)
    props.onSnapshot?.(next)
    return next
  }

  const controller: DjController = {
    snapshot: () => dj.snapshot(),
    targetMoods: () => dj.targetMoods(),
    skipNext: () => emitSnap(dj.skipNext()),
    setStation: (id) => {
      activeStation = id
      dj.setStation(id)
      return emitSnap(dj.skipNext())
    },
    setAutoRotate: (enabled, everyTracks) =>
      emitSnap(dj.setAutoRotate(enabled, everyTracks)),
    setBarsPerTrack: (bars) => emitSnap(dj.setBarsPerTrack(bars)),
    recordTelemetry: (options) => createTelemetryEvent(dj.snapshot(), options),
  }

  createEffect(
    () => ({
      onController: props.onController,
      onSnapshot: props.onSnapshot,
    }),
    ({ onController, onSnapshot }) => {
      onController?.(controller)
      onSnapshot?.(untrack(snap))
    }
  )

  createEffect(
    () => props.station,
    (nextStation) => {
      if (nextStation === activeStation) return
      activeStation = nextStation
      dj.setStation(nextStation)
      emitSnap(dj.skipNext())
    }
  )

  createEffect(
    () => props.barsPerTrack,
    (bars) => {
      if (bars === undefined || bars === untrack(snap).barsPerTrack) return
      emitSnap(dj.setBarsPerTrack(bars))
    }
  )

  const activeRig = createMemo<Rig>(() => getRigById(activeTrack().rigId))
  const pendingTarget = createMemo(
    () => (snap() as PendingHandoffCapable).pendingHandoff?.target
  )
  const targetSheet = createMemo(
    () => pendingTarget()?.sheet ?? snap().current.sheet
  )
  const effectiveTransitionStyle = createMemo<DjTransitionStyle>(
    () =>
      props.transitionStyle ??
      pendingTarget()?.transitionStyle ??
      activeTrack().transitionStyle
  )
  const playlist = createMemo(() => {
    const pending = pendingTarget()
    if (pending !== undefined) {
      return [snap().current.sheet, pending.sheet]
    }
    return [snap().current.sheet, snap().next.sheet]
  })
  const journeyMoods = createMemo<Partial<Moods>>(() => {
    // Track snapshot updates so base DJ journey moods advance with each track/arc step.
    snap()
    return dj.targetMoods()
  })

  const handleStatus = (status: SoundtrackStatus) => {
    const currentSnap = untrack(snap) as PendingHandoffCapable
    const pending = currentSnap.pendingHandoff
    const matchedTrack =
      pending !== undefined && status.activeSheet === pending.target.sheet.name
        ? pending.target
        : status.activeSheet === currentSnap.current.sheet.name
          ? currentSnap.current
          : undefined

    if (matchedTrack !== undefined) {
      setActiveTrack((prev) =>
        prev.sheetName === matchedTrack.sheet.name &&
        prev.rigId === matchedTrack.rigId &&
        prev.seed === matchedTrack.seed &&
        prev.transitionStyle === matchedTrack.transitionStyle
          ? prev
          : {
              sheetName: matchedTrack.sheet.name,
              rigId: matchedTrack.rigId,
              seed: matchedTrack.seed,
              transitionStyle: matchedTrack.transitionStyle,
            }
      )
      if (
        pending !== undefined &&
        matchedTrack === pending.target &&
        (dj as CommitCapableDj).commitHandoff !== undefined &&
        (dj as CommitCapableDj).commitHandoff?.(status.bar)
      ) {
        emitSnap(dj.snapshot())
      }
    }
    if (status.bar > lastHandledBar) {
      lastHandledBar = status.bar
      if (dj.onBar(status.bar)) {
        emitSnap(dj.snapshot())
      } else {
        // Notify UI consumers (transport progress bar, bar counter, phrase sweep)
        // on every bar without triggering internal playlist/deck signal churn.
        props.onSnapshot?.(dj.snapshot())
      }
    }
    props.onStatus?.(status)
  }

  return (
    <Soundtrack
      rig={activeRig()}
      pack={props.pack ?? outrunPack}
      sheets={playlist()}
      targetSheet={targetSheet()}
      transitionStyle={effectiveTransitionStyle()}
      seed={activeTrack().seed}
      playing={props.playing}
      volume={props.volume}
      fade={props.fade ?? 1.5}
      tempoBars={props.tempoBars}
      baseMoods={journeyMoods()}
      cue={props.cue}
      moods={props.moods}
      production={props.production}
      mixEngineer={props.mixEngineer}
      mutedParts={props.mutedParts}
      soloPart={props.soloPart}
      synthFactory={props.synthFactory}
      onStatus={handleStatus}
      onKeyChange={props.onKeyChange}
      onActivity={props.onActivity}
      onLiveRig={props.onLiveRig}
      onHealthEvent={props.onHealthEvent}
      onHealthSnapshot={props.onHealthSnapshot}
    />
  )
}
