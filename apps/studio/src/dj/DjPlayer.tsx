import { useStartAudio } from '@heygrady/solid-tone/components'
import type { Midi } from '@heygrady/tone-midi'
import type { Rig, SoundMoods } from '@heygrady/tone-session'
import {
  Soundtrack,
  type SoundtrackStatus,
} from '@heygrady/tone-session/soundtrack'
import type { BarInspection } from '@heygrady/tone-song'
import { library } from '@heygrady/tone-song/outrun'
import type { JSX } from '@solidjs/web'
import { createMemo, createSignal, onCleanup, onSettled } from 'solid-js'
import './dj.css'
import {
  createLiveDj,
  type DjStationId,
  type DjTelemetryEvent,
  type DjTelemetryTag,
  getRig,
  loadTelemetryEvents,
  saveTelemetryEvent,
} from './djAdapter.js'
import { SignalFlow } from './SignalFlow.js'
import { TransportBar } from './TransportBar.js'

const LED_DECAY_MS = 160

/**
 * Default infinite synthwave DJ Radio and live Signal-Flow Patchbay view,
 * backed by `@heygrady/tone-session/dj`, `<Soundtrack>` live hooks, and
 * `Song.findPlan(bar)` introspection.
 */
export function DjPlayer(): JSX.Element {
  const startAudio = useStartAudio()
  const dj = createLiveDj('synthwave-fm')

  const [playing, setPlaying] = createSignal(false)
  const [volume, setVolume] = createSignal(-2)
  const [snapshot, setSnapshot] = createSignal(dj.snapshot())
  const [telemetry, setTelemetry] = createSignal<readonly DjTelemetryEvent[]>(
    loadTelemetryEvents()
  )
  const [activeParts, setActiveParts] = createSignal<ReadonlySet<string>>(
    new Set()
  )
  const [activePlan, setActivePlan] = createSignal<BarInspection | undefined>(
    undefined
  )
  const [liveRig, setLiveRig] = createSignal<Rig | undefined>(undefined)
  const [liveMoods, setLiveMoods] = createSignal<SoundMoods | undefined>(
    undefined
  )

  const ledTimers = new Map<string, ReturnType<typeof setTimeout>>()
  onCleanup(() => {
    for (const timer of ledTimers.values()) clearTimeout(timer)
    ledTimers.clear()
  })

  const baseRig = createMemo(() => getRig(snapshot().current.rigId))
  const displayRig = createMemo(() => liveRig() ?? baseRig())
  const targetMoods = createMemo(() => {
    const snap = snapshot()
    const stage = snap.station.arc[snap.current.arcStageIndex]
    return stage?.moods ?? dj.targetMoods()
  })
  const displayMoods = createMemo(() => liveMoods() ?? targetMoods())

  const togglePlay = () => {
    void startAudio()
    setPlaying((on) => !on)
  }

  const nextTrack = () => {
    void startAudio()
    setSnapshot(dj.skipNext())
  }

  const selectStation = (id: DjStationId) => {
    void startAudio()
    setSnapshot(dj.setStation(id))
  }

  const selectBarsPerTrack = (bars: number) => {
    setSnapshot(dj.setBarsPerTrack(bars))
  }

  const handleStatus = (status: SoundtrackStatus) => {
    setSnapshot(dj.onBar(status.bar))
    if (status.plan !== undefined) {
      setActivePlan(status.plan)
    }
  }

  const handleActivity = (midi: Midi) => {
    if (midi.kind !== 'on') return
    const part = midi.part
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
  }

  const handleLiveRig = (rig: Rig, moods: SoundMoods) => {
    setLiveRig(rig)
    setLiveMoods(moods)
  }

  const submitFeedback = (
    tags: readonly DjTelemetryTag[],
    note: string
  ): DjTelemetryEvent => {
    const plan = activePlan()
    const event = dj.recordTelemetry(tags, note, {
      moods: displayMoods(),
      activeRig: snapshot().current.rigId,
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
    const ask = () => void startAudio()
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
    return () => {
      window.removeEventListener('pointerdown', ask)
      window.removeEventListener('keydown', onKeyDown)
    }
  })

  return (
    <main class="dj-shell">
      <Soundtrack
        rig={baseRig()}
        sheets={[snapshot().current.sheet, snapshot().next.sheet]}
        targetSheet={snapshot().current.sheet}
        library={library}
        seed={snapshot().current.seed}
        playing={playing()}
        volume={volume()}
        moods={targetMoods()}
        tempoBars={8}
        transitionStyle={snapshot().current.transitionStyle}
        onStatus={handleStatus}
        onActivity={handleActivity}
        onLiveRig={handleLiveRig}
      />

      <TransportBar
        playing={playing()}
        volume={volume()}
        snapshot={snapshot()}
        telemetryCount={telemetry().length}
        telemetryEvents={telemetry()}
        onTogglePlay={togglePlay}
        onNextTrack={nextTrack}
        onSelectStation={selectStation}
        onSelectBarsPerTrack={selectBarsPerTrack}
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
    </main>
  )
}
