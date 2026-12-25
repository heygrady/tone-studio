/**
 * Sequencer Hooks Tests
 *
 * Tests for createGenerator and createTransformer primitives,
 * plus useSequencer and useClip context hooks.
 */

import { createRoot, createSignal, flush } from 'solid-js'
import { describe, expect, it, vi } from 'vite-plus/test'
import { mount } from '../../../test/mount.ts'
import type { ClipContextValue } from '../src/context.js'
import { ClipContext } from '../src/context.js'
import {
  createGenerator,
  createTransformer,
  useClip,
  useSequencer,
} from '../src/hooks.js'
import type { GeneratorFn } from '../src/primitives/generator.js'
import type { NoteEvent } from '../src/primitives/types.js'

/** Creates a minimal ClipContext value for testing */
function createMockClipContext(
  overrides: Partial<ClipContextValue> = {}
): ClipContextValue {
  return {
    emit: vi.fn(),
    register: vi.fn(),
    getBarRange: () => ({ start: 0, end: 4 }),
    ...overrides,
  }
}

const mountInClip = (clip: ClipContextValue, Child: () => null) =>
  mount(() => (
    <ClipContext value={clip}>
      <Child />
    </ClipContext>
  ))

/** Creates a NoteEvent for testing */
function createNoteEvent(overrides: Partial<NoteEvent> = {}): NoteEvent {
  return {
    pitch: 60,
    time: '0:0:0',
    duration: '0:1:0',
    velocity: 0.8,
    ...overrides,
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Context Hook Error Tests
// ─────────────────────────────────────────────────────────────────────────────

describe('useSequencer', () => {
  it('throws when used outside Sequencer', () => {
    expect(() => {
      createRoot(() => useSequencer())
    }).toThrow('useSequencer must be used within <Sequencer>')
  })
})

describe('useClip', () => {
  it('throws when used outside Clip', () => {
    expect(() => {
      createRoot(() => useClip())
    }).toThrow('useClip must be used within <Clip>')
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// createTransformer
// ─────────────────────────────────────────────────────────────────────────────

describe('createTransformer', () => {
  it('throws when used outside Clip', () => {
    expect(() => {
      createRoot(() => createTransformer((events) => events))
    }).toThrow('Transformer must be used within a <Clip />')
  })

  it.each([
    [undefined, 0],
    [{ priority: 200 }, 200],
  ])('registers with options %o at priority %i', (options, priority) => {
    const unregister = vi.fn()
    const clip = createMockClipContext({
      register: vi.fn(() => unregister),
    })
    const transformFn = (events: NoteEvent[]) => events
    const Transformer = () => createTransformer(transformFn, options)

    const unmount = mountInClip(clip, Transformer)
    expect(clip.register).toHaveBeenCalledExactlyOnceWith(
      expect.any(Symbol),
      transformFn,
      priority
    )

    unmount()
    expect(unregister).toHaveBeenCalledOnce()
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// createGenerator
// ─────────────────────────────────────────────────────────────────────────────

describe('createGenerator', () => {
  it('throws when used outside Clip', () => {
    expect(() => {
      createRoot(() => createGenerator(() => []))
    }).toThrow('Generator must be used within a <Clip />')
  })

  it('returns null for headless component convention', () => {
    let returnValue: unknown = 'sentinel'
    const unmount = mountInClip(createMockClipContext(), () => {
      returnValue = createGenerator(() => [])
      return null
    })

    expect(returnValue).toBeNull()
    unmount()
  })

  it('calls emit with events when generator produces notes', () => {
    const clip = createMockClipContext()
    const events = [
      createNoteEvent({ pitch: 60 }),
      createNoteEvent({ pitch: 64 }),
    ]
    const unmount = mountInClip(clip, () => createGenerator(() => events))

    expect(clip.emit).toHaveBeenCalledExactlyOnceWith(events, undefined)
    unmount()
  })

  it('does not call emit when generator returns empty array', () => {
    const clip = createMockClipContext()
    const unmount = mountInClip(clip, () => createGenerator(() => []))

    expect(clip.emit).not.toHaveBeenCalled()
    unmount()
  })

  it('runs for every bar range, and not when a signal it reads changes', () => {
    const [barRange, setBarRange] = createSignal({ start: 4, end: 8 })
    const [density, setDensity] = createSignal(1)
    const generatorFn = vi.fn<GeneratorFn>()
    const unmount = mountInClip(
      createMockClipContext({ getBarRange: barRange }),
      () =>
        createGenerator((range) => {
          generatorFn(range)
          return Array.from({ length: density() }, () => createNoteEvent())
        })
    )
    expect(generatorFn).toHaveBeenLastCalledWith({ barStart: 4, barEnd: 8 })

    setDensity(2)
    flush()
    expect(generatorFn).toHaveBeenCalledOnce()

    setBarRange({ start: 8, end: 12 })
    flush()
    expect(generatorFn).toHaveBeenLastCalledWith({ barStart: 8, barEnd: 12 })
    unmount()
  })
})
