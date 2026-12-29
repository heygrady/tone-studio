import {
  type AudioHealthSnapshot,
  createHealthLogger,
} from '@heygrady/tone-core'
import type { Midi } from '@heygrady/tone-midi'
import {
  prepareWasmSynthEngine,
  type WasmSynthFactory,
} from '@heygrady/tone-rack-wasm'
import wasmUrl from '@heygrady/tone-rack-wasm/wasm/tone_synth.wasm?url'
import type { MixSpotlight, Rig, SoundMoods } from '@heygrady/tone-session'
import {
  DJ_STATION_IDS,
  type DjSnapshot as EngineSnapshot,
} from '@heygrady/tone-session/dj'
import {
  type DjController,
  DjSoundtrack,
  type SoundtrackStatus,
  type SynthInstrumentFactory,
} from '@heygrady/tone-session/soundtrack'
import type { BarInspection } from '@heygrady/tone-song'
import type { JSX } from '@solidjs/web'
import { createMemo, createSignal, onCleanup, Show, untrack } from 'solid-js'
import * as Tone from 'tone'
import workletUrl from '../audio/tone-synth.worklet.ts?worker&url'
import { useAudioUnlock } from '../shared/useAudioUnlock.js'
import './dj.css'
import { ConsoleStrip } from './ConsoleStrip.js'
import { DawRack } from './DawRack.js'
import {
  buildTelemetryEvent,
  DJ_TRACK_LENGTHS,
  type DjSnapshot,
  type DjStationId,
  type DjTelemetryEvent,
  type DjTelemetryTag,
  getRig,
  loadTelemetryEvents,
  saveTelemetryEvent,
  toUiSnapshot,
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
  drift: boolean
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
      return {
        ...(parsed as HmrDjState),
        drift: typeof parsed.drift === 'boolean' ? parsed.drift : true,
      }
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
      drift: true,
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
  const rawDrift = params.get('drift')
  const drift =
    rawDrift === '0' || rawDrift === 'false'
      ? false
      : rawDrift === '1' || rawDrift === 'true'
        ? true
        : true
  return { playing: false, station, seed, bars, track, drift }
}

function syncUrl(
  station: DjStationId,
  seed: string,
  track: number,
  bars: number,
  drift: boolean
): void {
  if (typeof window === 'undefined') return
  const params = new URLSearchParams(window.location.search)
  params.set('station', station)
  params.set('seed', seed)
  params.set('track', String(track))
  params.set('bars', String(bars))
  params.set('drift', drift ? '1' : '0')
  const next = `${window.location.pathname}?${params.toString()}`
  try {
    window.history.replaceState(null, '', next)
  } catch {
    // Ignore history API restrictions.
  }
}

/**
 * Default infinite synthwave DJ Radio and live Signal-Flow Patchbay view,
 * wrapping `<DjSoundtrack>` directly for atomic ActiveDeck handoffs, native
 * `<Channel solo>` Mute/Solo, and event-driven AudioHealth snapshots.
 */
export function DjPlayer(): JSX.Element {
  const initial = readInitialUrlParams()
  const [playing, setPlaying] = createSignal(initial.playing)
  const [volume, setVolume] = createSignal(-2)
  const [stationId, setStationId] = createSignal<DjStationId>(initial.station)
  const [barsPerTrack, setBarsPerTrack] = createSignal<number>(initial.bars)
  const [snapshot, setSnapshot] = createSignal<DjSnapshot | undefined>(
    undefined
  )
  let djController: DjController | undefined

  if (import.meta.hot !== undefined) {
    import.meta.hot.dispose(() => {
      try {
        const snap = untrack(snapshot)
        if (snap === undefined) return
        const state: HmrDjState = {
          playing: untrack(playing),
          station: snap.station.id,
          seed: initial.seed,
          bars: snap.barsPerTrack,
          track: snap.current.index,
          drift: snap.autoRotate.enabled,
        }
        window.sessionStorage.setItem(HMR_KEY, JSON.stringify(state))
      } catch {
        // Ignore storage errors during HMR.
      }
    })
  }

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

  const startAudio = useAudioUnlock({
    onUnlock: () => {
      if (engineMode() === 'wasm') ensureWasmEngine()
    },
    onToggleSpace: () => setPlaying((on) => !on),
  })

  const activeSynthFactory = createMemo<SynthInstrumentFactory | undefined>(
    () => (engineMode() === 'wasm' ? wasmFactory() : undefined)
  )

  let lastSyncedTrack = -1
  let lastSyncedStation: DjStationId | undefined
  let lastSyncedBars = -1
  let lastSyncedDrift: boolean | undefined

  const maybeSyncUrl = (snap: DjSnapshot) => {
    if (
      snap.current.index === lastSyncedTrack &&
      snap.station.id === lastSyncedStation &&
      snap.barsPerTrack === lastSyncedBars &&
      snap.autoRotate.enabled === lastSyncedDrift
    ) {
      return
    }
    lastSyncedTrack = snap.current.index
    lastSyncedStation = snap.station.id
    lastSyncedBars = snap.barsPerTrack
    lastSyncedDrift = snap.autoRotate.enabled
    syncUrl(
      snap.station.id,
      initial.seed,
      snap.current.index,
      snap.barsPerTrack,
      snap.autoRotate.enabled
    )
  }

  const handleEngineSnapshot = (engineSnap: EngineSnapshot) => {
    const uiSnap = toUiSnapshot(engineSnap)
    setSnapshot(uiSnap)
    maybeSyncUrl(uiSnap)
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

  const fallbackRig = createMemo(() => {
    const snap = snapshot()
    return getRig(snap?.current.rigId ?? 'nightdrive')
  })
  const displayRig = createMemo(() => liveRig() ?? fallbackRig())
  const fallbackMoods = createMemo<SoundMoods>(() => {
    const snap = snapshot()
    const stage = snap?.station.arc[snap.current.arcStageIndex]
    return stage?.moods ?? { energy: 0.6, brightness: 0.55, space: 0.65 }
  })
  const displayMoods = createMemo(() => liveMoods() ?? fallbackMoods())

  const togglePlay = () => {
    void startAudio()
    setPlaying((on) => !on)
  }

  const nextTrack = () => {
    void startAudio()
    djController?.skipNext()
  }

  const selectStation = (id: DjStationId) => {
    void startAudio()
    setStationId(id)
    djController?.setStation(id)
  }

  const toggleAutoRotate = () => {
    const current = snapshot()
    if (current === undefined) return
    djController?.setAutoRotate(!current.autoRotate.enabled)
  }

  const selectEngineMode = (mode: DjEngineMode) => {
    setEngineMode(mode)
    if (mode === 'wasm') {
      void startAudio()
    }
  }

  const selectBarsPerTrack = (bars: number) => {
    setBarsPerTrack(bars)
    djController?.setBarsPerTrack(bars)
  }

  const handleStatus = (status: SoundtrackStatus) => {
    if (status.plan !== undefined) {
      setActivePlan(status.plan)
    }
    setSpotlight(status.spotlight)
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
        const snap = untrack(snapshot)
        try {
          void fetch('/api/telemetry', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({
              kind: 'audio-health',
              event,
              track: snap?.current.index,
              stationId: snap?.station.id,
              activeRig: snap?.current.rigId,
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

  const submitFeedback = (
    tags: readonly DjTelemetryTag[],
    note: string
  ): DjTelemetryEvent => {
    const ctrl = djController
    const raw = ctrl?.snapshot()
    if (ctrl === undefined || raw === undefined) {
      throw new Error('DJ controller not initialized')
    }
    const plan = activePlan()
    const health = healthSnapshot()
    const liveState: Record<string, unknown> = {
      moods: displayMoods(),
      activeRig: raw.current.rigId,
      engineMode: engineMode(),
      visualSync: visualSync(),
      volume: volume(),
      mutedParts: [...mutedParts()],
      soloPart: soloPart(),
      ...(health !== undefined && { healthSnapshot: health }),
      ...(plan !== undefined && {
        section: plan.section,
        chord: plan.chord,
        patterns: plan.patterns,
      }),
    }
    const payload = ctrl.recordTelemetry({
      kind: 'sounds-bad',
      ...(tags.length > 0 && { tag: tags.join(',') }),
      ...(note.length > 0 && { note }),
      ...(typeof window !== 'undefined' && { url: window.location.href }),
      liveState,
    })
    const event = buildTelemetryEvent(raw, payload, tags, note)
    setTelemetry(saveTelemetryEvent(event))
    return event
  }

  return (
    <main class="dj-shell">
      <DjSoundtrack
        station={stationId()}
        seed={initial.seed}
        initialTrack={initial.track}
        autoRotate={{ enabled: initial.drift, everyTracks: 3 }}
        barsPerTrack={barsPerTrack()}
        playing={playing()}
        volume={volume()}
        tempoBars={8}
        fade={RIG_CROSSFADE_S}
        mutedParts={mutedParts()}
        soloPart={soloPart()}
        synthFactory={activeSynthFactory()}
        onController={(ctrl) => {
          djController = ctrl
        }}
        onSnapshot={handleEngineSnapshot}
        onStatus={handleStatus}
        onActivity={handleActivity}
        onLiveRig={handleLiveRig}
        onHealthEvent={healthLogger.handleEvent}
        onHealthSnapshot={setHealthSnapshot}
      />

      <Show when={snapshot()}>
        {(snap) => (
          <>
            <TransportBar
              playing={playing()}
              volume={volume()}
              snapshot={snap()}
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
              snapshot={snap()}
              rig={displayRig()}
              moods={displayMoods()}
              playing={playing()}
              activeParts={activeParts()}
              plan={activePlan()}
            />
          </>
        )}
      </Show>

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
