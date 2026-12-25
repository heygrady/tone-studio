/**
 * StoreGenerator Tests
 *
 * Tests that StoreGenerator queries an EventStore for the correct
 * track and bar range, emits the returned events downstream, and
 * calls invalidateImmediate when a track version signal changes.
 */

import { type Accessor, createSignal, flush } from 'solid-js'
import { describe, expect, it, vi } from 'vite-plus/test'
import { mount } from '../../../test/mount.ts'
import type { ClipContextValue, SequencerContextValue } from '../src/context.js'
import { ClipContext, SequencerContext } from '../src/context.js'
import type { EventStore } from '../src/EventStore.js'
import type { NoteEvent } from '../src/primitives/types.js'
import { StoreGenerator } from '../src/StoreGenerator.js'

/** Creates a mock EventStore with a configurable query response */
function createMockStore(queryResponse: NoteEvent[] = []): EventStore {
  return {
    query: vi.fn(() => queryResponse),
    updateClip: vi.fn(),
    rebuild: vi.fn(),
    totalBars: () => 16,
    chordAt: () => undefined,
  }
}

const getBarRange = () => ({ start: 2, end: 6 })

/** Mounts a StoreGenerator inside a clip and a sequencer that only record */
function mountGenerator(trackId: string, store: EventStore) {
  const clip: ClipContextValue = {
    emit: vi.fn(),
    register: vi.fn(),
    getBarRange,
  }
  const sequencer: SequencerContextValue = {
    getBarRange,
    dispatch: vi.fn(),
    invalidate: vi.fn(),
    invalidateImmediate: vi.fn(),
  }
  const unmount = mount(() => (
    <SequencerContext value={sequencer}>
      <ClipContext value={clip}>
        <StoreGenerator trackId={trackId} store={store} />
      </ClipContext>
    </SequencerContext>
  ))
  return { clip, sequencer, unmount }
}

describe('StoreGenerator', () => {
  it('queries the store with the correct trackId and bar range', () => {
    const store = createMockStore()
    const { unmount } = mountGenerator('drums', store)

    expect(store.query).toHaveBeenCalledWith('drums', 2, 6)
    unmount()
  })

  it('emits events returned by store.query', () => {
    const events: NoteEvent[] = [
      { pitch: 60, time: '2:0:0', duration: '0:1:0', velocity: 0.8 },
      { pitch: 64, time: '2:2:0', duration: '0:1:0', velocity: 0.7 },
    ]
    const { clip, unmount } = mountGenerator('keys', createMockStore(events))

    expect(clip.emit).toHaveBeenCalledWith(events, undefined)
    unmount()
  })

  it('calls invalidateImmediate when track version signal changes', () => {
    const [trackVersion, setTrackVersion] = createSignal(0)
    const getTrackVersion = (): Accessor<number> => trackVersion
    const { sequencer, unmount } = mountGenerator('bass', {
      ...createMockStore(),
      getTrackVersion,
    })

    // Version 0 — should NOT call invalidateImmediate (skip initial)
    expect(sequencer.invalidateImmediate).not.toHaveBeenCalled()

    // Bump version to trigger the live edit effect
    setTrackVersion(1)
    flush()

    expect(sequencer.invalidateImmediate).toHaveBeenCalledOnce()
    unmount()
  })

  it('does not call invalidateImmediate when getTrackVersion is absent', () => {
    const { sequencer, unmount } = mountGenerator('bass', createMockStore())

    expect(sequencer.invalidateImmediate).not.toHaveBeenCalled()
    unmount()
  })
})
