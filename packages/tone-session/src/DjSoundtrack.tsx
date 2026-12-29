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

/**
 * High-level infinite DJ radio component wrapping `<Soundtrack>`.
 * Owns `createDj`, atomic `ActiveDeck` handoff (`playingRigId`, `playingSeed`,
 * `playingTransitionStyle`) synced strictly on `switchBar`, `lastHandledBar`
 * dedupe, and `getRigById` so any game or studio page gets endless harmonically
 * mixed music in ~10 lines.
 */
export function DjSoundtrack(props: DjSoundtrackProps): JSX.Element {
  const initialStation = untrack(() => props.station)
  const initialSeed = untrack(() => props.seed ?? 'dj-session')
  const initialBars = untrack(() => props.barsPerTrack ?? 48)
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
  const [playingRigId, setPlayingRigId] = createSignal<DjRigId>(
    initialSnap.current.rigId
  )
  const [playingSeed, setPlayingSeed] = createSignal<Seed>(
    initialSnap.current.seed
  )
  const [playingTransitionStyle, setPlayingTransitionStyle] =
    createSignal<DjTransitionStyle>(initialSnap.current.transitionStyle)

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

  untrack(() => {
    props.onController?.(controller)
    props.onSnapshot?.(initialSnap)
  })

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

  const activeRig = createMemo<Rig>(() => getRigById(playingRigId()))
  const playlist = createMemo(() => [snap().current.sheet, snap().next.sheet])
  const journeyMoods = createMemo<Partial<Moods>>(() => {
    // Track snapshot updates so base DJ journey moods advance with each track/arc step.
    snap()
    return dj.targetMoods()
  })

  const handleStatus = (status: SoundtrackStatus) => {
    const current = untrack(snap)
    if (status.activeSheet === current.current.sheet.name) {
      setPlayingRigId((prev) =>
        prev === current.current.rigId ? prev : current.current.rigId
      )
      setPlayingSeed((prev) =>
        prev === current.current.seed ? prev : current.current.seed
      )
      setPlayingTransitionStyle((prev) =>
        prev === current.current.transitionStyle
          ? prev
          : current.current.transitionStyle
      )
    }
    if (status.bar > lastHandledBar) {
      lastHandledBar = status.bar
      if (dj.onBar(status.bar)) {
        emitSnap(dj.snapshot())
      }
    }
    props.onStatus?.(status)
  }

  return (
    <Soundtrack
      rig={activeRig()}
      pack={props.pack ?? outrunPack}
      sheets={playlist()}
      targetSheet={snap().current.sheet}
      transitionStyle={props.transitionStyle ?? playingTransitionStyle()}
      seed={playingSeed()}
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
