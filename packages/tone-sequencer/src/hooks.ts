import { createAudioEffect } from '@heygrady/solid-tone/primitives'
import { untrack, useContext } from 'solid-js'
import type { DispatchOptions } from './context.js'
import { ClipContext, SequencerContext } from './context.js'
import type { GeneratorFn } from './primitives/generator.js'
import type { TransformFn } from './primitives/transformer.js'
import { _cascade } from './profiling/cascadeProfiler.js'

export const useSequencer = () => {
  const ctx = useContext(SequencerContext)
  if (!ctx) throw new Error('useSequencer must be used within <Sequencer>')
  return ctx
}

export const useClip = () => {
  const ctx = useContext(ClipContext)
  if (!ctx) throw new Error('useClip must be used within <Clip>')
  return ctx
}

/**
 * Primitive to create a transformer.
 * Registers the transform function with the parent Clip and handles cleanup.
 *
 * @param transformFn - The function that transforms NoteEvents
 * @param options.priority - Pipeline priority (lower runs first). Default: 0
 *   - 0–99: Pre-processing (Transpose, Invert)
 *   - 100–199: Correction (Quantize, Swing)
 *   - 200–299: Performance (Arp, Velocity, Accent)
 *   - 300+: Polish (Humanize, Filter)
 */
export function createTransformer(
  transformFn: TransformFn,
  options?: { priority?: number | undefined }
): null {
  const ctx = useContext(ClipContext)
  if (!ctx) throw new Error('Transformer must be used within a <Clip />')

  const id = Symbol('transformer')
  const priority = options?.priority ?? 0

  createAudioEffect(
    () => undefined,
    () => ctx.register(id, transformFn, priority)
  )

  return null
}

/**
 * Primitive to create a generator.
 * Observes the parent Clip's bar range and emits generated events.
 *
 * **Reactivity:** The generator re-runs only when `ctx.getBarRange()` changes.
 * Props accessed inside the callback are read at execution time but do not
 * independently trigger re-execution. Prop changes take effect on the next
 * bar-range update.
 *
 * @param generatorFn - Pure function that produces NoteEvents for a bar range.
 *   Called reactively whenever the bar range changes.
 *
 * @example
 * ```tsx
 * const MyGenerator: Component<{ density: number }> = (props) => {
 *   createGenerator((ctx) => {
 *     const events: NoteEvent[] = []
 *     for (let bar = ctx.barStart; bar < ctx.barEnd; bar++) {
 *       events.push({ pitch: 60, time: `${bar}:0:0`, duration: '0:1:0', velocity: 0.8 })
 *     }
 *     return events
 *   })
 *   return null
 * }
 * ```
 */
export function createGenerator(
  generatorFn: GeneratorFn,
  options?: { emitOptions?: DispatchOptions | undefined }
): null {
  const ctx = useContext(ClipContext)
  if (!ctx) throw new Error('Generator must be used within a <Clip />')

  createAudioEffect(ctx.getBarRange, (range) => {
    if (_cascade.firstGenAt === 0) _cascade.firstGenAt = performance.now()

    // untrack: what generatorFn reads (harmony plan, groove model, macros) is
    // read as it is now. This matches pull-based scheduling: once a bar is
    // generated, it is final for that window.
    const t0 = performance.now()
    const events = untrack(() =>
      generatorFn({ barStart: range.start, barEnd: range.end })
    )
    _cascade.genTime += performance.now() - t0
    _cascade.genCount++
    if (events.length > 0) {
      const t1 = performance.now()
      ctx.emit(events, options?.emitOptions)
      _cascade.emitTime += performance.now() - t1
    }
    _cascade.lastGenAt = performance.now()
  })

  return null
}
