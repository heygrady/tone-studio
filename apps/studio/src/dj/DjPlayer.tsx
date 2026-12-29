import { useStartAudio } from '@heygrady/solid-tone/components'
import {
  type AudioHealthEvent,
  type AudioHealthSnapshot,
  type AudioMonitor,
  createHealthLogger,
} from '@heygrady/tone-core'
import type { Midi } from '@heygrady/tone-midi'
import {
  prepareWasmSynthEngine,
  type WasmSynthFactory,
} from '@heygrady/tone-rack-wasm'
import wasmUrl from '@heygrady/tone-rack-wasm/wasm/tone_synth.wasm?url'
import type { MixSpotlight, Rig, SoundMoods } from '@heygrady/tone-session'
import { DJ_STATION_IDS } from '@heygrady/tone-session/dj'
import {
  Soundtrack,
  type SoundtrackStatus,
  type SynthInstrumentFactory,
} from '@heygrady/tone-session/soundtrack'
import type {
  BarInspection,
  DjTransitionStyle,
  Seed,
} from '@heygrady/tone-song'
import { library } from '@heygrady/tone-song/outrun'
import type { JSX } from '@solidjs/web'
import {
  createMemo,
  createSignal,
  onCleanup,
  onSettled,
  untrack,
} from 'solid-js'
import * as Tone from 'tone'
import workletUrl from '../audio/tone-synth.worklet.ts?worker&url'
import './dj.css'
import { ConsoleStrip } from './ConsoleStrip.js'
import { DawRack } from './DawRack.js'
import {
  createLiveDj,
  DJ_TRACK_LENGTHS,
  type DjRigId,
  type DjStationId,
  type DjTelemetryEvent,
  type DjTelemetryTag,
  getRig,
  loadTelemetryEvents,
  saveTelemetryEvent,
} from './djAdapter.js'
import { SignalFlow } from './SignalFlow.js'
import {
  type DjEngineMode,
  type DjVisualSync,
  TransportBar,
} from './TransportBar.js'

const LED_DECAY_MS = 160
const SYNTH_NOTE_DECAY_MS = 650
const DRUM_NOTE_DECAY_MS = 160
const RIG_CROSSFADE_S = 1.5
const HMR_KEY = 'tone-studio.dj-hmr.v1'

interface HmrDjState {
  playing: boolean
  station: DjStationId
  seed: string
  bars: number
  track: number
}

function readHmrState(): HmrDjState | undefined {
  if (typeof window === 'undefined') return undefined
  try {
    const raw = window.sessionStorage.getItem(HMR_KEY)
    if (raw === null) return undefined
    window.sessionStorage.removeItem(HMR_KEY)
    const parsed = JSON.parse(raw) as Partial<HmrDjState>
    if (
      typeof parsed.playing === 'boolean' &&
      isStationId(parsed.station ?? null) &&
      typeof parsed.seed === 'string' &&
      typeof parsed.bars === 'number' &&
      typeof parsed.track === 'number'
    ) {
      return parsed as HmrDjState
    }
  } catch {
    // Ignore storage failures.
  }
  return undefined
}

function isStationId(value: string | null): value is DjStationId {
  return value !== null && (DJ_STATION_IDS as readonly string[]).includes(value)
}

function readInitialUrlParams(): HmrDjState {
  const restored = readHmrState()
  if (restored !== undefined) return restored
  if (typeof window === 'undefined') {
    return {
      playing: false,
      station: 'synthwave-fm',
      seed: 'radio-1',
      bars: 48,
      track: 1,
    }
  }
  const params = new URLSearchParams(window.location.search)
  const rawStation = params.get('station')
  const station = isStationId(rawStation) ? rawStation : 'synthwave-fm'
  const seed = params.get('seed') ?? `radio-${Math.floor(Date.now() % 100_000)}`
  const rawBars = Number(params.get('bars'))
  const bars = (DJ_TRACK_LENGTHS as readonly number[]).includes(rawBars)
    ? rawBars
    : rawBars >= 16 && rawBars <= 128
      ? Math.round(rawBars)
      : 48
  const rawTrack = Number(params.get('track'))
  const track =
    Number.isFinite(rawTrack) && rawTrack >= 1
      ? Math.min(200, Math.round(rawTrack))
      : 1
  return { playing: false, station, seed, bars, track }
}

function syncUrl(
  station: DjStationId,
  seed: string,
  track: number,
  bars: number
): void {
  if (typeof window === 'undefined') return
  const params = new URLSearchParams(window.location.search)
  params.set('station', station)
  params.set('seed', seed)
  params.set('track', String(track))
  params.set('bars', String(bars))
  const next = `${window.location.pathname}?${params.toString()}`
  try {
    window.history.replaceState(null, '', next)
  } catch {
    // Ignore history API restrictions.
  }
}

/**
 * Default infinite synthwave DJ Radio and live Signal-Flow Patchbay view,
 * backed by `@heygrady/tone-session/dj`, `<Soundtrack>` live hooks, and
 * `Song.findPlan(bar)` introspection.
 */
export function DjPlayer(): JSX.Element {
  const startAudio = useStartAudio()
  const initial = readInitialUrlParams()
  const dj = createLiveDj(initial.station, initial.seed, initial.bars)
  for (let i = 1; i < initial.track; i++) {
    dj.skipNext()
  }

  const initialSnap = dj.snapshot()
  const [playing, setPlaying] = createSignal(initial.playing)
  const [volume, setVolume] = createSignal(-2)
  const [snapshot, setSnapshot] = createSignal(initialSnap)

  if (import.meta.hot !== undefined) {
    import.meta.hot.dispose(() => {
      try {
        const snap = dj.snapshot()
        const state: HmrDjState = {
          playing: untrack(playing),
          station: snap.station.id,
          seed: initial.seed,
          bars: snap.barsPerTrack,
          track: snap.current.index,
        }
        window.sessionStorage.setItem(HMR_KEY, JSON.stringify(state))
      } catch {
        // Ignore storage errors during HMR.
      }
    })
  }
  const [playingRigId, setPlayingRigId] = createSignal<DjRigId>(
    initialSnap.current.rigId
  )
  const [playingSeed, setPlayingSeed] = createSignal<Seed>(
    initialSnap.current.seed
  )
  const [playingTransitionStyle, setPlayingTransitionStyle] =
    createSignal<DjTransitionStyle>(initialSnap.current.transitionStyle)
  const [telemetry, setTelemetry] = createSignal<readonly DjTelemetryEvent[]>(
    loadTelemetryEvents()
  )
  const [activeParts, setActiveParts] = createSignal<ReadonlySet<string>>(
    new Set()
  )
  const [activeNotes, setActiveNotes] = createSignal<
    Readonly<Record<string, ReadonlySet<number>>>
  >({})
  const [activePlan, setActivePlan] = createSignal<BarInspection | undefined>(
    undefined
  )
  const [spotlight, setSpotlight] = createSignal<MixSpotlight | undefined>(
    undefined
  )
  const [mutedParts, setMutedParts] = createSignal<ReadonlySet<string>>(
    new Set()
  )
  const [soloPart, setSoloPart] = createSignal<string | null>(null)
  const [liveRig, setLiveRig] = createSignal<Rig | undefined>(undefined)
  const [liveMoods, setLiveMoods] = createSignal<SoundMoods | undefined>(
    undefined
  )
  const [healthSnapshot, setHealthSnapshot] = createSignal<
    AudioHealthSnapshot | undefined
  >(undefined)
  const [engineMode, setEngineMode] = createSignal<DjEngineMode>('wasm')
  const [visualSync, setVisualSync] = createSignal<DjVisualSync>('audio')
  const [wasmFactory, setWasmFactory] = createSignal<
    SynthInstrumentFactory | undefined
  >(undefined)
  const [wasmStatus, setWasmStatus] = createSignal<
    'idle' | 'loading' | 'ready' | 'unavailable'
  >('idle')

  let wasmBootPromise: Promise<void> | undefined
  const ensureWasmEngine = () => {
    if (wasmFactory() !== undefined || wasmStatus() === 'unavailable') return
    if (wasmBootPromise !== undefined) return
    setWasmStatus('loading')
    wasmBootPromise = prepareWasmSynthEngine({
      workletUrl,
      wasmUrl,
    })
      .then((factory: WasmSynthFactory | undefined) => {
        if (factory === undefined) {
          setWasmStatus('unavailable')
          return
        }
        const adapted: SynthInstrumentFactory = (profile, name) =>
          factory(profile, name) as ReturnType<SynthInstrumentFactory>
        setWasmFactory(() => adapted)
        setWasmStatus('ready')
      })
      .catch(() => {
        setWasmStatus('unavailable')
      })
      .finally(() => {
        wasmBootPromise = undefined
      })
  }

  const activeSynthFactory = createMemo<SynthInstrumentFactory | undefined>(
    () => (engineMode() === 'wasm' ? wasmFactory() : undefined)
  )

  syncUrl(
    initialSnap.station.id,
    initial.seed,
    initialSnap.current.index,
    initialSnap.barsPerTrack
  )

  let lastStatusBar = -1
  let lastSyncedTrack = initialSnap.current.index
  let lastSyncedStation = initialSnap.station.id
  let lastSyncedBars = initialSnap.barsPerTrack

  const maybeSyncUrl = (snap: typeof initialSnap) => {
    if (
      snap.current.index === lastSyncedTrack &&
      snap.station.id === lastSyncedStation &&
      snap.barsPerTrack === lastSyncedBars
    ) {
      return
    }
    lastSyncedTrack = snap.current.index
    lastSyncedStation = snap.station.id
    lastSyncedBars = snap.barsPerTrack
    syncUrl(
      snap.station.id,
      initial.seed,
      snap.current.index,
      snap.barsPerTrack
    )
  }

  const ledTimers = new Map<string, ReturnType<typeof setTimeout>>()
  const noteTimers = new Map<string, ReturnType<typeof setTimeout>>()
  const pendingVisualTimers = new Set<ReturnType<typeof setTimeout>>()
  onCleanup(() => {
    for (const timer of pendingVisualTimers) clearTimeout(timer)
    pendingVisualTimers.clear()
    for (const timer of ledTimers.values()) clearTimeout(timer)
    ledTimers.clear()
    for (const timer of noteTimers.values()) clearTimeout(timer)
    noteTimers.clear()
  })

  const baseRig = createMemo(() => getRig(playingRigId()))
  const soundtrackRig = createMemo((): Rig => {
    const rig = baseRig()
    const muted = mutedParts()
    const solo = soloPart()
    if (solo === null && muted.size === 0) return rig
    const muteOf = <T extends NonNullable<Rig['parts'][keyof Rig['parts']]>>(
      part: keyof Rig['parts'],
      strip: T | undefined
    ): T | undefined => {
      if (strip === undefined) return undefined
      const isMuted = solo !== null ? part !== solo : muted.has(part)
      return { ...strip, channel: { ...strip.channel, mute: isMuted } }
    }
    const nextLayers =
      rig.layers === undefined
        ? undefined
        : Object.fromEntries(
            Object.entries(rig.layers).map(([name, layer]) => {
              const isMuted =
                solo !== null ? layer.role !== solo : muted.has(layer.role)
              return [
                name,
                { ...layer, channel: { ...layer.channel, mute: isMuted } },
              ]
            })
          )
    return {
      ...rig,
      parts: {
        ...rig.parts,
        drums: muteOf('drums', rig.parts.drums),
        bass: muteOf('bass', rig.parts.bass),
        chords: muteOf('chords', rig.parts.chords),
        arp: muteOf('arp', rig.parts.arp),
        lead: muteOf('lead', rig.parts.lead),
      },
      ...(nextLayers !== undefined && { layers: nextLayers }),
    }
  })
  const toggleMute = (part: string) => {
    setMutedParts((prev) => {
      const next = new Set(prev)
      if (next.has(part)) next.delete(part)
      else next.add(part)
      return next
    })
  }
  const toggleSolo = (part: string) => {
    setSoloPart((prev) => (prev === part ? null : part))
  }
  const resetMuteSolo = () => {
    setMutedParts(new Set<string>())
    setSoloPart(null)
  }
  const displayRig = createMemo(() => liveRig() ?? soundtrackRig())
  const targetMoods = createMemo(() => {
    const snap = snapshot()
    const stage = snap.station.arc[snap.current.arcStageIndex]
    return stage?.moods ?? dj.targetMoods()
  })
  const displayMoods = createMemo(() => liveMoods() ?? targetMoods())

  const togglePlay = () => {
    void startAudio().then(() => {
      if (engineMode() === 'wasm') ensureWasmEngine()
    })
    setPlaying((on) => !on)
  }

  const nextTrack = () => {
    void startAudio().then(() => {
      if (engineMode() === 'wasm') ensureWasmEngine()
    })
    const nextSnap = dj.skipNext()
    setSnapshot(nextSnap)
    maybeSyncUrl(nextSnap)
  }

  const selectStation = (id: DjStationId) => {
    void startAudio().then(() => {
      if (engineMode() === 'wasm') ensureWasmEngine()
    })
    const nextSnap = dj.setStation(id)
    setSnapshot(nextSnap)
    maybeSyncUrl(nextSnap)
  }

  const toggleAutoRotate = () => {
    const nextSnap = dj.setAutoRotate(!snapshot().autoRotate.enabled)
    setSnapshot(nextSnap)
  }

  const selectEngineMode = (mode: DjEngineMode) => {
    setEngineMode(mode)
    if (mode === 'wasm') {
      void startAudio().then(() => ensureWasmEngine())
    }
  }

  const selectBarsPerTrack = (bars: number) => {
    const nextSnap = dj.setBarsPerTrack(bars)
    setSnapshot(nextSnap)
    maybeSyncUrl(nextSnap)
  }

  const handleStatus = (status: SoundtrackStatus) => {
    if (status.plan !== undefined) {
      setActivePlan(status.plan)
    }
    setSpotlight(status.spotlight)

    const currentSnap = snapshot()
    // Sync ActiveDeck handoff (rig, seed, transitionStyle) atomically when
    // the new track actually enters on switchBar, never 4 bars early.
    if (status.activeSheet === currentSnap.current.sheet.name) {
      if (playingRigId() !== currentSnap.current.rigId) {
        setPlayingRigId(currentSnap.current.rigId)
      }
      if (playingSeed() !== currentSnap.current.seed) {
        setPlayingSeed(currentSnap.current.seed)
      }
      if (playingTransitionStyle() !== currentSnap.current.transitionStyle) {
        setPlayingTransitionStyle(currentSnap.current.transitionStyle)
      }
    }

    // Guard against duplicate synchronous emitStatus calls from transitionTo.
    if (status.bar <= lastStatusBar) return
    lastStatusBar = status.bar

    const nextSnap = dj.onBar(status.bar)
    setSnapshot(nextSnap)
    maybeSyncUrl(nextSnap)
  }

  const releaseNote = (part: string, note: number) => {
    const key = `${part}:${note}`
    const existing = noteTimers.get(key)
    if (existing !== undefined) {
      clearTimeout(existing)
      noteTimers.delete(key)
    }
    setActiveNotes((prev) => {
      const current = prev[part]
      if (current === undefined || !current.has(note)) return prev
      const nextSet = new Set(current)
      nextSet.delete(note)
      return { ...prev, [part]: nextSet }
    })
  }

  const applyActivity = (midi: Midi) => {
    const part = midi.part
    if (midi.kind === 'off') {
      releaseNote(part, midi.note)
      return
    }

    const existing = ledTimers.get(part)
    if (existing !== undefined) clearTimeout(existing)

    setActiveParts((prev) => {
      if (prev.has(part)) return prev
      const next = new Set(prev)
      next.add(part)
      return next
    })

    const timer = setTimeout(() => {
      ledTimers.delete(part)
      setActiveParts((prev) => {
        if (!prev.has(part)) return prev
        const next = new Set(prev)
        next.delete(part)
        return next
      })
    }, LED_DECAY_MS)
    ledTimers.set(part, timer)

    // Track individual live MIDI notes for DawRack keyboards & drum pads.
    const noteKey = `${part}:${midi.note}`
    const existingNoteTimer = noteTimers.get(noteKey)
    if (existingNoteTimer !== undefined) clearTimeout(existingNoteTimer)
    setActiveNotes((prev) => {
      const current = prev[part]
      if (current !== undefined && current.has(midi.note)) return prev
      const nextSet = new Set(current)
      nextSet.add(midi.note)
      return { ...prev, [part]: nextSet }
    })
    const autoMs = part === 'drums' ? DRUM_NOTE_DECAY_MS : SYNTH_NOTE_DECAY_MS
    noteTimers.set(
      noteKey,
      setTimeout(() => releaseNote(part, midi.note), autoMs)
    )
  }

  const handleActivity = (midi: Midi) => {
    if (visualSync() === 'lookahead') {
      applyActivity(midi)
      return
    }
    const delayMs = Math.max(
      0,
      (midi.at - Tone.getContext().currentTime) * 1000
    )
    if (delayMs <= 4) {
      applyActivity(midi)
      return
    }
    const timer = setTimeout(() => {
      pendingVisualTimers.delete(timer)
      applyActivity(midi)
    }, delayMs)
    pendingVisualTimers.add(timer)
  }

  const handleLiveRig = (rig: Rig, moods: SoundMoods) => {
    setLiveRig(rig)
    setLiveMoods(moods)
  }

  const healthLogger = createHealthLogger({
    globalKey: '__studioAudioHealth',
    onEvent: (event) => {
      if (
        event.kind === 'nan-poison' ||
        event.kind === 'silent-dropout' ||
        event.kind === 'clock-frozen' ||
        event.kind === 'audio-error'
      ) {
        try {
          void fetch('/api/telemetry', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              kind: 'audio-health',
              event,
              track: snapshot().current.index,
              stationId: snapshot().station.id,
              activeRig: playingRigId(),
            }),
          }).catch(() => {
            // Ignore outside dev server.
          })
        } catch {
          // Ignore fetch errors.
        }
      }
    },
  })

  const handleHealthEvent = (event: AudioHealthEvent) => {
    const mon = (
      window as unknown as { __toneAudioMonitor?: AudioMonitor | undefined }
    ).__toneAudioMonitor
    if (mon !== undefined) setHealthSnapshot(mon.snapshot())
    healthLogger.handleEvent(event)
  }

  const submitFeedback = (
    tags: readonly DjTelemetryTag[],
    note: string
  ): DjTelemetryEvent => {
    const plan = activePlan()
    const event = dj.recordTelemetry(tags, note, {
      moods: displayMoods(),
      activeRig: playingRigId(),
      queuedRig: snapshot().current.rigId,
      ...(plan !== undefined && {
        section: plan.section,
        chord: plan.chord,
        patterns: plan.patterns,
      }),
    })
    setTelemetry(saveTelemetryEvent(event))
    return event
  }

  onSettled(() => {
    const ask = () => {
      void startAudio().then(() => {
        if (engineMode() === 'wasm') ensureWasmEngine()
      })
    }
    const onKeyDown = (event: KeyboardEvent) => {
      ask()
      if (event.code !== 'Space' || event.repeat) return
      const target = event.target
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLButtonElement
      ) {
        return
      }
      event.preventDefault()
      setPlaying((on) => !on)
    }
    window.addEventListener('pointerdown', ask)
    window.addEventListener('keydown', onKeyDown)
    const healthTimer = setInterval(() => {
      const mon = (
        window as unknown as { __toneAudioMonitor?: AudioMonitor | undefined }
      ).__toneAudioMonitor
      if (mon !== undefined) setHealthSnapshot(mon.snapshot())
    }, 1000)
    return () => {
      clearInterval(healthTimer)
      window.removeEventListener('pointerdown', ask)
      window.removeEventListener('keydown', onKeyDown)
    }
  })

  return (
    <main class="dj-shell">
      <Soundtrack
        rig={soundtrackRig()}
        sheets={[snapshot().current.sheet, snapshot().next.sheet]}
        targetSheet={snapshot().current.sheet}
        library={library}
        seed={playingSeed()}
        playing={playing()}
        volume={volume()}
        moods={targetMoods()}
        tempoBars={8}
        fade={RIG_CROSSFADE_S}
        transitionStyle={playingTransitionStyle()}
        synthFactory={activeSynthFactory()}
        onStatus={handleStatus}
        onActivity={handleActivity}
        onLiveRig={handleLiveRig}
        onHealthEvent={handleHealthEvent}
      />

      <TransportBar
        playing={playing()}
        volume={volume()}
        snapshot={snapshot()}
        healthSnapshot={healthSnapshot()}
        engineMode={engineMode()}
        visualSync={visualSync()}
        wasmStatus={wasmStatus()}
        telemetryCount={telemetry().length}
        telemetryEvents={telemetry()}
        onTogglePlay={togglePlay}
        onNextTrack={nextTrack}
        onSelectStation={selectStation}
        onToggleAutoRotate={toggleAutoRotate}
        onSelectBarsPerTrack={selectBarsPerTrack}
        onSelectEngineMode={selectEngineMode}
        onSelectVisualSync={setVisualSync}
        onVolumeChange={setVolume}
        onSubmitFeedback={submitFeedback}
      />

      <SignalFlow
        snapshot={snapshot()}
        rig={displayRig()}
        moods={displayMoods()}
        playing={playing()}
        activeParts={activeParts()}
        plan={activePlan()}
      />

      <DawRack
        rig={displayRig()}
        playing={playing()}
        engineMode={engineMode()}
        wasmStatus={wasmStatus()}
        activeParts={activeParts()}
        activeNotes={activeNotes()}
      />

      <ConsoleStrip
        rig={displayRig()}
        playing={playing()}
        activeParts={activeParts()}
        volume={volume()}
        spotlight={spotlight()}
        mutedParts={mutedParts()}
        soloPart={soloPart()}
        onToggleMute={toggleMute}
        onToggleSolo={toggleSolo}
        onResetMuteSolo={resetMuteSolo}
      />
    </main>
  )
}
