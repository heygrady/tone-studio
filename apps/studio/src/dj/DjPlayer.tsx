import { useStartAudio } from '@heygrady/solid-tone/components'
import {
  Soundtrack,
  type SoundtrackStatus,
} from '@heygrady/tone-session/soundtrack'
import { library } from '@heygrady/tone-song/outrun'
import type { JSX } from '@solidjs/web'
import { createMemo, createSignal, onSettled } from 'solid-js'
import './dj.css'
import {
  createLocalDj,
  type DjStationId,
  type DjTelemetryEvent,
  type DjTelemetryTag,
  getRig,
  loadTelemetryEvents,
  saveTelemetryEvent,
} from './djAdapter.js'
import { SignalFlow } from './SignalFlow.js'
import { TransportBar } from './TransportBar.js'

/**
 * Default infinite synthwave DJ Radio and live Signal-Flow Patchbay view.
 *
 * TODO(dj-merge): Wire `@heygrady/tone-session/dj`, `<Soundtrack onActivity={...}>`,
 * and `Song.findPlan(bar)` once Lanes 1 & 2 merge.
 */
export function DjPlayer(): JSX.Element {
  const startAudio = useStartAudio()
  const dj = createLocalDj('synthwave-fm')

  const [playing, setPlaying] = createSignal(false)
  const [volume, setVolume] = createSignal(-2)
  const [snapshot, setSnapshot] = createSignal(dj.snapshot())
  const [telemetry, setTelemetry] = createSignal<readonly DjTelemetryEvent[]>(
    loadTelemetryEvents()
  )
  const [activeParts, setActiveParts] = createSignal<ReadonlySet<string>>(
    new Set(['drums', 'bass'])
  )

  const activeRig = createMemo(() => getRig(snapshot().current.rigId))
  const activeMoods = createMemo(() => {
    const snap = snapshot()
    const stage = snap.station.arc[snap.current.arcStageIndex]
    return stage?.moods ?? { energy: 0.6, brightness: 0.55, space: 0.68 }
  })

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
    const nextSnap = dj.onBar(status.bar)
    setSnapshot(nextSnap)
    // Gentle visual LED pulse synced to bar ticks until `onActivity` merges.
    const pulse = new Set<string>(['drums', 'bass'])
    if (status.bar % 2 === 0) pulse.add('chords')
    if (status.bar % 2 === 1) pulse.add('arp')
    if (status.bar % 4 === 2) pulse.add('lead')
    setActiveParts(pulse)
  }

  const submitFeedback = (
    tags: readonly DjTelemetryTag[],
    note: string
  ): DjTelemetryEvent => {
    const snap = snapshot()
    const event: DjTelemetryEvent = {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      at: new Date().toISOString(),
      kind: 'sounds-bad',
      tags,
      ...(note.length > 0 && { note }),
      stationId: snap.station.id,
      barsPerTrack: snap.barsPerTrack,
      barInTrack: snap.barInTrack,
      track: {
        index: snap.current.index,
        name: snap.current.sheet.name,
        seed: snap.current.seed,
        style: snap.current.style,
        form: snap.current.form,
        key: snap.current.key,
        tempo: snap.current.tempo,
        rig: snap.current.rigId,
        transitionStyle: snap.current.transitionStyle,
      },
      nextTrack: {
        name: snap.next.sheet.name,
        style: snap.next.style,
        key: snap.next.key,
        tempo: snap.next.tempo,
        rig: snap.next.rigId,
        keyRelation: snap.next.keyRelation,
      },
      moods: activeMoods(),
    }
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
        rig={activeRig()}
        sheets={[snapshot().current.sheet, snapshot().next.sheet]}
        targetSheet={snapshot().current.sheet}
        library={library}
        seed={snapshot().current.seed}
        playing={playing()}
        volume={volume()}
        moods={activeMoods()}
        tempoBars={8}
        onStatus={handleStatus}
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
        rig={activeRig()}
        moods={activeMoods()}
        playing={playing()}
        activeParts={activeParts()}
      />
    </main>
  )
}
