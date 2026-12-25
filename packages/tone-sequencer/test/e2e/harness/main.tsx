import { AudioRoot, useStartAudio } from '@heygrady/solid-tone/components'
import { RoutingContext } from '@heygrady/solid-tone/primitives'
import { render } from '@solidjs/web'
import { createSignal, onSettled, type ParentProps, Show } from 'solid-js'
import { getDestination } from 'tone'
import {
  Clip,
  Sequencer,
  Transport,
  TransportProvider,
} from '../../../src/index.js'
import { MockInstrument, type TriggerEvent } from '../shared/MockInstrument.js'
import type { SequencerHarnessWindow } from '../shared/types.js'
import { DoubleVelocity, TestGenerator } from './sequencerDemo.js'

/** Gives its children a track ID, which is all the sequencer needs to know. */
const TestTrack = (props: ParentProps<{ id: string }>) => (
  <RoutingContext
    value={{
      get trackId() {
        return props.id
      },
      inputNode: getDestination(),
      outputNode: getDestination(),
    }}
  >
    {props.children}
  </RoutingContext>
)

const Harness = () => {
  const [triggered, setTriggered] = createSignal<TriggerEvent[]>([])
  const [addEffect, setAddEffect] = createSignal(false)
  const [emitKey, setEmitKey] = createSignal(0)
  const startAudio = useStartAudio()

  // Expose controls to window for Playwright
  ;(window as unknown as SequencerHarnessWindow).testControls = {
    startAudio: async () => startAudio(),
    enableEffect: () => setAddEffect(true),
    emit: () => setEmitKey((prev) => prev + 1),
    getTriggered: () => triggered(),
    reset: () => setTriggered([]),
  }

  onSettled(() => {
    void startAudio()
  })

  return (
    <Transport autoStart>
      <TestTrack id="test-track">
        <Sequencer>
          <Clip>
            <TestGenerator emitKey={emitKey()} />
            <Show when={addEffect()}>
              <DoubleVelocity />
            </Show>
          </Clip>
        </Sequencer>
        <MockInstrument
          id="mock-synth"
          onTrigger={(e) => setTriggered((prev) => [...prev, e])}
        />
      </TestTrack>
    </Transport>
  )
}

const App = () => (
  <AudioRoot>
    <TransportProvider>
      <Harness />
    </TransportProvider>
  </AudioRoot>
)

const root = document.getElementById('root')
if (!root) {
  throw new Error('Expected #root element in test harness')
}
render(() => <App />, root)
