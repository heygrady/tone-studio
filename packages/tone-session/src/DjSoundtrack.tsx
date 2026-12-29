import type { AudioHealthEvent, AudioHealthSnapshot } from '@heygrady/tone-core'
import type { Midi } from '@heygrady/tone-midi'
import {
  createDeckMixer,
  type DeckMixerSnapshot,
  resolveMixOutStartBar,
} from '@heygrady/tone-mixer'
import type {
  DjTransitionStyle,
  GenrePack,
  Moods,
  Seed,
  StyleName,
} from '@heygrady/tone-song'
import { outrunPack, PACKS, type PackName } from '@heygrady/tone-song/packs'
import type { JSX } from '@solidjs/web'
import { createEffect, createMemo, createSignal, Show, untrack } from 'solid-js'
import type { MusicCue } from './director.js'
import {
  createDj,
  createTelemetryEvent,
  type DjRigId,
  type DjSnapshot,
  type DjStationId,
  type DjTelemetryEvent,
  type DjTrack,
} from './dj/index.js'
import type { DeckBarInspection, DeckSlotAssignment } from './DualDeckSlot.js'
import { DualDeckSoundtrack } from './DualDeckSoundtrack.js'
import type { MixEngineer } from './mixEngineer.js'
import { type ProductionMode, resolveProduction } from './production.js'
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
  /** Optional genre pack override. When omitted, chosen dynamically from each track's style. */
  readonly pack?: GenrePack | undefined
  /** Bars to play per track before automatic handoff to Deck B. Default `48`. */
  readonly barsPerTrack?: number | undefined
  /**
   * When `true`, cue track handoffs from `ArrangementCueSheet.mixOutStartBar`
   * instead of cutting at `barsPerTrack`. Defaults to `true` when `dualDeck: true`,
   * otherwise `false`.
   */
  readonly useNaturalCueOut?: boolean | undefined
  /**
   * When `true`, enable the overlapping 2-slot A/B `DualDeckSoundtrack` engine
   * (Deck B lazily latched on first crossfade). Default `false` (zero extra DSP cost).
   */
  readonly dualDeck?: boolean | undefined
  /** Overlap length in bars when `dualDeck: true`. Default `4`. */
  readonly overlapBars?: number | undefined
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
  /** Called with dual-deck mixer state updates when `dualDeck: true`. */
  readonly onDeckMixerSnapshot?:
    | ((snapshot: DeckMixerSnapshot) => void)
    | undefined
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
  readonly style: StyleName
  readonly rigId: DjRigId
  readonly seed: Seed
  readonly transitionStyle: DjTransitionStyle
}

function packForStyle(style: StyleName): GenrePack {
  return style in PACKS ? PACKS[style as PackName] : outrunPack
}

export function DjSoundtrack(props: DjSoundtrackProps): JSX.Element {
  const isDualDeck = untrack(() => props.dualDeck === true)
  const overlapBars = untrack(() =>
    Math.max(1, Math.min(16, Math.round(props.overlapBars ?? 4)))
  )
  const initialStation = untrack(() => props.station)
  const initialSeed = untrack(() => props.seed ?? 'dj-session')
  const initialBars = untrack(() => props.barsPerTrack ?? 48)
  const initialVariableLength = untrack(
    () => props.variableTrackLength === true
  )
  const initialNaturalCue = untrack(() => props.useNaturalCueOut ?? isDualDeck)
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
    ...(initialNaturalCue ? { useNaturalCueOut: true } : {}),
    ...(initialVariableLength ? { variableTrackLength: true } : {}),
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
    style: initialSnap.current.style,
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

  // Dual-deck state (only allocated/used when `dualDeck: true`).
  const buildAssignment = (
    track: DjTrack,
    startBar: number
  ): DeckSlotAssignment => {
    const resolvedPack = untrack(() => props.pack) ?? packForStyle(track.style)
    return {
      trackKey: `${track.index}:${track.seed}:${startBar}`,
      sheet: track.sheet,
      rig: getRigById(track.rigId),
      library: resolvedPack.library,
      seed: track.seed,
      startBar,
      production: resolveProduction(untrack(() => props.production)),
    }
  }

  const mixer = isDualDeck
    ? createDeckMixer({
        initialDeck: 'A',
        initialTempo: initialSnap.current.tempo,
      })
    : undefined

  const [deckA, setDeckA] = createSignal<DeckSlotAssignment>(
    buildAssignment(initialSnap.current, 0)
  )
  const [deckB, setDeckB] = createSignal<DeckSlotAssignment | undefined>(
    undefined
  )
  let currentTrackStartBar = 0
  let pendingDualCommit = false

  const cueDualDeckTarget = (target: DjTrack, startBar: number) => {
    if (mixer === undefined) return
    const currentSnap = dj.snapshot()
    const mixSnap = mixer.snapshot()
    const incomingDeck = mixSnap.activeDeck === 'A' ? 'B' : 'A'
    const assignment = buildAssignment(target, startBar)
    if (incomingDeck === 'B') {
      setDeckB(assignment)
    } else {
      setDeckA(assignment)
    }
    const style = untrack(() => props.transitionStyle) ?? target.transitionStyle
    const cuedSnap = mixer.cue({
      startBar,
      overlapBars,
      style,
      fromTempo: currentSnap.current.tempo,
      toTempo: target.tempo,
    })
    pendingDualCommit = true
    props.onDeckMixerSnapshot?.(cuedSnap)
  }

  const controller: DjController = {
    snapshot: () => dj.snapshot(),
    targetMoods: () => dj.targetMoods(),
    skipNext: () => {
      if (isDualDeck && mixer !== undefined) {
        const nextTarget = dj.snapshot().next
        const startBar = Math.max(0, lastHandledBar + 1)
        cueDualDeckTarget(nextTarget, startBar)
        return emitSnap(dj.snapshot())
      }
      return emitSnap(dj.skipNext())
    },
    setStation: (id) => {
      activeStation = id
      dj.setStation(id)
      if (isDualDeck && mixer !== undefined) {
        const nextTarget = dj.snapshot().next
        const startBar = Math.max(0, lastHandledBar + 1)
        cueDualDeckTarget(nextTarget, startBar)
        return emitSnap(dj.snapshot())
      }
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
      if (isDualDeck && mixer !== undefined) {
        cueDualDeckTarget(dj.snapshot().next, Math.max(0, lastHandledBar + 1))
        emitSnap(dj.snapshot())
        return
      }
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

  const journeyMoods = createMemo<Partial<Moods>>(() => {
    snap()
    return dj.targetMoods()
  })

  let lastDualKey: string | undefined
  const handleDualDeckBar = (
    bar: number,
    at: number,
    mixSnap: DeckMixerSnapshot,
    inspection?: DeckBarInspection
  ) => {
    lastHandledBar = bar
    const prevSnap = dj.snapshot()
    // If a crossfade just completed on the shared clock, promote DJ state.
    if (
      pendingDualCommit &&
      (mixSnap.phase === 'PLAYING_A' || mixSnap.phase === 'PLAYING_B')
    ) {
      pendingDualCommit = false
      const promoted =
        prevSnap.pendingHandoff !== undefined
          ? dj.commitHandoff(bar)
          : dj.skipNext()
      currentTrackStartBar = bar
      setActiveTrack({
        sheetName: promoted.current.sheet.name,
        style: promoted.current.style,
        rigId: promoted.current.rigId,
        seed: promoted.current.seed,
        transitionStyle: promoted.current.transitionStyle,
      })
      emitSnap(promoted)
    } else if (!pendingDualCommit && dj.onBar(bar)) {
      const afterCue = dj.snapshot()
      const target = afterCue.pendingHandoff?.target ?? afterCue.next
      const startBar = resolveMixOutStartBar({
        trackStartBar: currentTrackStartBar,
        currentBar: bar,
        fallbackBars: afterCue.barsPerTrack,
        overlapBars,
        mixOutStartBar: initialNaturalCue
          ? afterCue.current.sheet.cueSheet?.mixOutStartBar
          : undefined,
      })
      cueDualDeckTarget(target, startBar)
      emitSnap(afterCue)
    } else {
      props.onSnapshot?.(dj.snapshot())
    }

    const liveSnap = dj.snapshot()
    const liveKey = inspection?.key ?? liveSnap.current.key
    if (liveKey !== lastDualKey) {
      lastDualKey = liveKey
      props.onKeyChange?.(liveKey)
    }
    props.onStatus?.({
      bar,
      at,
      activeSheet: liveSnap.current.sheet.name,
      ...(inspection?.plan !== undefined && { plan: inspection.plan }),
      ...(inspection?.spotlight !== undefined && {
        spotlight: inspection.spotlight,
      }),
      ...(liveSnap.pendingHandoff !== undefined && {
        pendingSheet: liveSnap.pendingHandoff.target.sheet.name,
        switchBar: liveSnap.pendingHandoff.switchBar,
      }),
    })
  }

  // Default single-deck path (zero extra DSP nodes).
  const activeRig = createMemo<Rig>(() => getRigById(activeTrack().rigId))
  const activePack = createMemo<GenrePack>(
    () => props.pack ?? packForStyle(activeTrack().style)
  )
  const pendingTarget = createMemo(() => snap().pendingHandoff?.target)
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

  const handleStatus = (status: SoundtrackStatus) => {
    const currentSnap = untrack(snap)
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
        prev.style === matchedTrack.style &&
        prev.rigId === matchedTrack.rigId &&
        prev.seed === matchedTrack.seed &&
        prev.transitionStyle === matchedTrack.transitionStyle
          ? prev
          : {
              sheetName: matchedTrack.sheet.name,
              style: matchedTrack.style,
              rigId: matchedTrack.rigId,
              seed: matchedTrack.seed,
              transitionStyle: matchedTrack.transitionStyle,
            }
      )
      if (pending !== undefined && matchedTrack === pending.target) {
        emitSnap(dj.commitHandoff(status.bar))
      }
    }
    if (status.bar > lastHandledBar) {
      lastHandledBar = status.bar
      if (dj.onBar(status.bar)) {
        emitSnap(dj.snapshot())
      } else {
        props.onSnapshot?.(dj.snapshot())
      }
    }
    props.onStatus?.(status)
  }

  return (
    <Show
      when={isDualDeck ? mixer : undefined}
      fallback={
        <Soundtrack
          rig={activeRig()}
          pack={activePack()}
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
      }
    >
      {(activeMixer) => (
        <DualDeckSoundtrack
          deckA={deckA()}
          deckB={deckB()}
          mixer={activeMixer()}
          playing={props.playing}
          volume={props.volume}
          fade={props.fade ?? 1.5}
          baseMoods={journeyMoods()}
          cue={props.cue}
          moods={props.moods}
          mixEngineer={props.mixEngineer}
          mutedParts={props.mutedParts}
          soloPart={props.soloPart}
          synthFactory={props.synthFactory}
          onBar={handleDualDeckBar}
          onMixerSnapshot={props.onDeckMixerSnapshot}
          onActivity={props.onActivity}
          onLiveRig={props.onLiveRig}
          onHealthEvent={props.onHealthEvent}
          onHealthSnapshot={props.onHealthSnapshot}
        />
      )}
    </Show>
  )
}
