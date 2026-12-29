import type { AudioHealthEvent } from '@heygrady/tone-core'
import type { Midi } from '@heygrady/tone-midi'
import type { DjTransitionStyle, Moods, Seed } from '@heygrady/tone-song'
import { outrunPack } from '@heygrady/tone-song/packs'
import type { JSX } from '@solidjs/web'
import { createEffect, createMemo, createSignal, untrack } from 'solid-js'
import type { MusicCue } from './director.js'
import {
  createDj,
  type DjRigId,
  type DjSnapshot,
  type DjStationId,
} from './dj/index.js'
import type { MixEngineer } from './mixEngineer.js'
import type { ProductionMode } from './production.js'
import type { SynthInstrumentFactory } from './RigConsole.js'
import { getRigById } from './rigs/index.js'
import type { Rig, SoundMoods } from './session.js'
import { Soundtrack, type SoundtrackStatus } from './Soundtrack.js'

export interface DjSoundtrackProps {
  /** Active DJ radio station. Switching triggers a smooth phrase-boundary handoff. */
  readonly station: DjStationId
  /** Base deterministic seed for the infinite track sequence. */
  readonly seed?: Seed | undefined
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
  /** Optional custom synth factory (e.g. WASM `AudioWorklet`). */
  readonly synthFactory?: SynthInstrumentFactory | undefined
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
}

/**
 * High-level infinite DJ radio component wrapping `<Soundtrack>`.
 * Owns `createDj`, `playingRigId` synced strictly on `switchBar`,
 * `lastHandledBar` dedupe, and `getRigById` so any game or studio page
 * gets endless harmonically mixed music in ~10 lines.
 */
export function DjSoundtrack(props: DjSoundtrackProps): JSX.Element {
  const initialStation = untrack(() => props.station)
  const initialSeed = untrack(() => props.seed ?? 'dj-session')
  const initialBars = untrack(() => props.barsPerTrack ?? 48)

  const dj = createDj({
    station: initialStation,
    seed: initialSeed,
    barsPerTrack: initialBars,
  })
  const [snap, setSnap] = createSignal<DjSnapshot>(dj.snapshot())
  const [playingRigId, setPlayingRigId] = createSignal<DjRigId>(
    dj.snapshot().current.rigId
  )
  const [playingSeed, setPlayingSeed] = createSignal<Seed>(
    dj.snapshot().current.seed
  )
  let activeStation: DjStationId = initialStation
  let lastHandledBar = -1

  const emitSnap = (next: DjSnapshot) => {
    setSnap(next)
    props.onSnapshot?.(next)
  }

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
      if (bars === undefined) return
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
    }
    if (status.bar !== lastHandledBar) {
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
      pack={outrunPack}
      sheets={playlist()}
      targetSheet={snap().current.sheet}
      transitionStyle={props.transitionStyle ?? snap().current.transitionStyle}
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
      synthFactory={props.synthFactory}
      onStatus={handleStatus}
      onKeyChange={props.onKeyChange}
      onActivity={props.onActivity}
      onLiveRig={props.onLiveRig}
      onHealthEvent={props.onHealthEvent}
    />
  )
}
