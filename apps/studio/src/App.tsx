import { AudioRoot } from '@heygrady/solid-tone/components'
import { readSession } from '@heygrady/tone-session'
import type { JSX } from '@solidjs/web'
import { For, Show } from 'solid-js'
import oneBass from '../../../library/sessions/one-bass.json'
import { Rack } from './rack/Rack.js'

const { session, errors } = readSession(oneBass)

const Errors = (): JSX.Element => (
  <ul class="errors">
    <For each={errors}>{(error) => <li>{error}</li>}</For>
  </ul>
)

export const App = (): JSX.Element => (
  <Show when={session} fallback={<Errors />}>
    {(start) => (
      <AudioRoot>
        <Rack session={start()} part="bass" />
      </AudioRoot>
    )}
  </Show>
)
