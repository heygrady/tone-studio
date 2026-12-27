import { type Accessor, createSignal, flush, onCleanup } from 'solid-js'
import { useClock } from './Clock.js'

/**
 * The step that is about to play, counted from the start. It changes a little
 * before the step is heard, like all that is planned.
 */
export function useStep(): Accessor<number> {
  const [step, setStep] = createSignal(0)
  const leave = useClock().listen({
    onStep({ index }) {
      setStep(index)
      // Now, and not when the browser is idle: a recording does not wait.
      flush()
    },
  })
  onCleanup(leave)
  return step
}
