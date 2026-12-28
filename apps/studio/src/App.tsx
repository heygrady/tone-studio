import { AudioRoot } from '@heygrady/solid-tone/components'
import { readSession } from '@heygrady/tone-session'
import type { JSX } from '@solidjs/web'
import { createSignal, For, Match, Show, Switch } from 'solid-js'
import oneBass from '../../../library/sessions/one-bass.json'
import { DjPlayer } from './dj/DjPlayer.js'
import { Rack } from './rack/Rack.js'
import { WasmRack } from './rack/WasmRack.js'
import { SoundtrackPlayer } from './soundtrack/SoundtrackPlayer.js'

const { session, errors } = readSession(oneBass)

type Tab = 'dj' | 'audition' | 'rack'

const Errors = (): JSX.Element => (
  <ul class="errors">
    <For each={errors}>{(error) => <li>{error}</li>}</For>
  </ul>
)

export const App = (): JSX.Element => {
  const [tab, setTab] = createSignal<Tab>('dj')

  return (
    <div class="shell">
      <nav class="tabs" aria-label="Studio views">
        <button
          type="button"
          class={{ tab: true, active: tab() === 'dj' }}
          aria-pressed={tab() === 'dj' ? 'true' : 'false'}
          onClick={() => setTab('dj')}
        >
          DJ
        </button>
        <button
          type="button"
          class={{ tab: true, active: tab() === 'audition' }}
          aria-pressed={tab() === 'audition' ? 'true' : 'false'}
          onClick={() => setTab('audition')}
        >
          Audition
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
        <Switch>
          <Match when={tab() === 'dj'}>
            <DjPlayer />
          </Match>
          <Match when={tab() === 'audition'}>
            <SoundtrackPlayer />
          </Match>
          <Match when={tab() === 'rack'}>
            <Show when={session} fallback={<Errors />}>
              {(start) => (
                <>
                  <Rack session={start()} part="bass" />
                  <WasmRack />
                </>
              )}
            </Show>
          </Match>
        </Switch>
      </AudioRoot>
    </div>
  )
}
