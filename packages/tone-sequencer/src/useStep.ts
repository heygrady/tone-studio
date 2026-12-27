import { type Accessor, createSignal, flush, onCleanup } from 'solid-js'
import { getContext } from 'tone'

/**
 * The step that is about to play, counted from the start. It changes a little
 * before the step is heard, like all that the sequencer plans.
 */
export function useStep(): Accessor<number> {
  const { transport } = getContext()
  const [step, setStep] = createSignal(0)
  const ticks = transport.PPQ / 4
  const id = transport.scheduleRepeat((time) => {
    setStep(Math.round(transport.getTicksAtTime(time) / ticks))
    // Now, and not when the browser is idle: a recording does not wait.
    flush()
  }, `${ticks}i`)
  onCleanup(() => transport.clear(id))
  return step
}
