import { AudioRoot } from '@heygrady/solid-tone/components'
import { readSession } from '@heygrady/tone-session'
import type { JSX } from '@solidjs/web'
import { createSignal, For, Show } from 'solid-js'
import oneBass from '../../../library/sessions/one-bass.json'
import { Rack } from './rack/Rack.js'
import { SoundtrackPlayer } from './soundtrack/SoundtrackPlayer.js'

const { session, errors } = readSession(oneBass)

type Tab = 'soundtrack' | 'rack'

const Errors = (): JSX.Element => (
  <ul class="errors">
    <For each={errors}>{(error) => <li>{error}</li>}</For>
  </ul>
)

export const App = (): JSX.Element => {
  const [tab, setTab] = createSignal<Tab>('soundtrack')

  return (
    <div class="shell">
      <nav class="tabs" aria-label="Studio views">
        <button
          type="button"
          class={{ tab: true, active: tab() === 'soundtrack' }}
          aria-pressed={tab() === 'soundtrack' ? 'true' : 'false'}
          onClick={() => setTab('soundtrack')}
        >
          Soundtrack
        </button>
        <button
          type="button"
          class={{ tab: true, active: tab() === 'rack' }}
          aria-pressed={tab() === 'rack' ? 'true' : 'false'}
          onClick={() => setTab('rack')}
        >
          Rack
        </button>
      </nav>
      <AudioRoot>
        <Show
          when={tab() === 'soundtrack'}
          fallback={
            <Show when={session} fallback={<Errors />}>
              {(start) => <Rack session={start()} part="bass" />}
            </Show>
          }
        >
          <SoundtrackPlayer />
        </Show>
      </AudioRoot>
    </div>
  )
}
