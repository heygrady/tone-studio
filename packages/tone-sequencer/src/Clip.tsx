import { createAudioEffect } from '@heygrady/solid-tone/primitives'
import type { ParentComponent } from 'solid-js'
import { createMemo, createSignal, untrack } from 'solid-js'
import type { ClipContextValue, DispatchOptions } from './context.js'
import { ClipContext } from './context.js'
import { useSequencer } from './hooks.js'
import type {
  TransformerRegistry,
  TransformFn,
} from './primitives/transformer.js'
import type { NoteEvent } from './primitives/types.js'
import { _cascade } from './profiling/cascadeProfiler.js'

export interface ClipProps {
  id?: string
  length?: string // Duration for looping
  when?: string // Section name (for conditional mounting)
}

export const Clip: ParentComponent<ClipProps> = (props) => {
  const sequencer = useSequencer()
  const [rawEmission, setRawEmission] = createSignal<{
    events: NoteEvent[]
    rangeStart: number
    rangeEnd: number
    dispatchOptions?: DispatchOptions
  } | null>(null)

  // Registry: Map<symbol, TransformFn>
  const [registry, setRegistry] = createSignal<TransformerRegistry>(new Map())
  let nextIndex = 0

  // Registration for child transformers
  const register = (id: symbol, fn: TransformFn, priority: number) => {
    const index = nextIndex
    nextIndex += 1
    setRegistry((prev) =>
      new Map(prev).set(id, {
        priority,
        index,
        transform: fn,
      })
    )
    return () => {
      setRegistry((prev) => {
        const next = new Map(prev)
        next.delete(id)
        return next
      })
    }
  }

  const pipeline = createMemo(() => {
    const entries = Array.from(registry().values())
    // Sort by priority (lower runs first), then by registration index for stability
    entries.sort((a, b) => {
      if (a.priority !== b.priority) return a.priority - b.priority
      return a.index - b.index
    })
    return entries.map((entry) => entry.transform)
  })

  // Execution Engine
  // Dispatch must use the bar-range captured at emit-time.
  // If we read current barRange here, fast write-head movement can pair
  // stale events with a new window key, causing duplicate schedule entries.
  createAudioEffect(
    () => {
      const emission = rawEmission()
      const transforms = pipeline()
      if (!emission || emission.events.length === 0) return null

      const t0 = performance.now()
      const events = transforms.reduce((acc, fn) => fn(acc), emission.events)
      _cascade.clipDispatchTime += performance.now() - t0
      return {
        events,
        windowKey: `${props.id ?? 'default'}:${emission.rangeStart}:${emission.rangeEnd}`,
        options: emission.dispatchOptions,
      }
    },
    (processed) => {
      if (processed === null) return
      const t0 = performance.now()
      sequencer.dispatch(
        processed.events,
        processed.windowKey,
        processed.options
      )
      _cascade.clipDispatchTime += performance.now() - t0
      _cascade.clipDispatchCount++
    }
  )

  const emit = (events: NoteEvent[], options?: DispatchOptions) => {
    const range = untrack(() => sequencer.getBarRange())
    setRawEmission(
      options
        ? {
            events,
            rangeStart: range.start,
            rangeEnd: range.end,
            dispatchOptions: options,
          }
        : {
            events,
            rangeStart: range.start,
            rangeEnd: range.end,
          }
    )
  }

  const context: ClipContextValue = {
    emit,
    register,
    getBarRange: sequencer.getBarRange,
  }

  return <ClipContext value={context}>{props.children}</ClipContext>
}
