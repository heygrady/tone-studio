/**
 * Shared test helpers for transformer tests.
 *
 * Provides a factory to render a transformer component inside a mock ClipContext,
 * capture the registered TransformFn, and return it for direct invocation.
 */

import type { Component } from 'solid-js'
import { mount } from '../../../../test/mount.ts'
import type { ClipContextValue } from '../../src/context.js'
import { ClipContext } from '../../src/context.js'
import type { TransformFn } from '../../src/primitives/transformer.js'
import type { NoteEvent } from '../../src/primitives/types.js'

/** Creates a NoteEvent with sensible defaults */
export function createNoteEvent(overrides: Partial<NoteEvent> = {}): NoteEvent {
  return {
    pitch: 60,
    time: '0:0:0',
    duration: '0:1:0',
    velocity: 0.8,
    ...overrides,
  }
}

/** Mount a transformer component and capture its registered TransformFn. */
export function renderTransformer<P extends Record<string, unknown>>(
  TransformerComponent: Component<P>,
  props: P
): { transform: TransformFn; priority: number; dispose: () => void } {
  let transform: TransformFn | undefined
  let priority = 0
  const clip: ClipContextValue = {
    emit: () => {},
    register: (_id, fn, ownPriority) => {
      transform = fn
      priority = ownPriority
      return () => {}
    },
    getBarRange: () => ({ start: 0, end: 1 }),
  }

  const dispose = mount(() => (
    <ClipContext value={clip}>
      <TransformerComponent {...props} />
    </ClipContext>
  ))
  if (!transform) throw new Error('Transformer did not register')

  return { transform, priority, dispose }
}
