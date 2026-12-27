import { useStartAudio } from '@heygrady/solid-tone/components'
import type { Part } from '@heygrady/tone-midi'
import {
  type Knob as KnobName,
  KNOBS,
  PROFILES,
} from '@heygrady/tone-rack/profiles'
import { createKeyboard, useComputerKeys } from '@heygrady/tone-sequencer'
import { type Session, Studio, usePatchBay } from '@heygrady/tone-session'
import type { JSX } from '@solidjs/web'
import {
  createSignal,
  createStore,
  For,
  onSettled,
  Show,
  untrack,
} from 'solid-js'
import { Keys } from './Keys.js'
import { Knob } from './Knob.js'
import { Meter } from './Meter.js'
import { useClipNotes } from './useClipNotes.js'
import { useOctave } from './useOctave.js'
import { useReading } from './useReading.js'
import { Wire } from './Wire.js'

export interface RackProps {
  /** What it starts with. Knobs change a copy */
  session: Session
  part: Part
}

/** One instrument of the live room, with its knobs and its keys. */
export function Rack(props: RackProps): JSX.Element {
  const [session, setSession] = createStore(
    untrack(() => structuredClone(props.session))
  )
  const [playing, setPlaying] = createSignal(false)
  const startAudio = useStartAudio()

  onSettled(() => {
    // The browser allows sound only after a click or a key, and may take it
    // back later. So every one of them asks again.
    const ask = () => void startAudio()
    const onKeyDown = (event: KeyboardEvent) => {
      ask()
      if (event.code !== 'Space' || event.repeat) return
      event.preventDefault()
      setPlaying((on) => !on)
    }
    window.addEventListener('pointerdown', ask)
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('pointerdown', ask)
      window.removeEventListener('keydown', onKeyDown)
    }
  })

  return (
    <Studio session={session} playing={playing()}>
      <Show when={session.rig.parts[props.part]}>
        {(own) => (
          <Panel
            session={session}
            part={props.part}
            name={own().profile.replaceAll('-', ' ')}
            range={PROFILES[own().profile].range}
            knobs={own().knobs}
            onTurn={(knob, value) =>
              setSession((draft) => {
                const part = draft.rig.parts[props.part]
                if (part) part.knobs[knob] = value
              })
            }
            playing={playing()}
            onPlay={() => setPlaying((on) => !on)}
          />
        )}
      </Show>
    </Studio>
  )
}

interface PanelProps {
  session: Session
  part: Part
  name: string
  range: readonly [low: number, high: number]
  knobs: Readonly<Record<KnobName, number>>
  onTurn: (knob: KnobName, value: number) => void
  playing: boolean
  onPlay: () => void
}

/** Inside the studio, so that it can play and measure. */
function Panel(props: PanelProps): JSX.Element {
  const keyboard = createKeyboard(usePatchBay(), () => props.part)
  const lowest = useOctave(() => props.range)
  useComputerKeys(keyboard, lowest)
  const fromClip = useClipNotes(
    () => props.session,
    () => props.part,
    () => props.playing
  )
  const reading = useReading()

  return (
    <main class="rack">
      <h1>{props.name}</h1>
      <div class="signal">
        <Wire reading={reading} />
        <button
          type="button"
          class="play"
          aria-label={props.playing ? 'Stop' : 'Play'}
          onClick={() => props.onPlay()}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={props.playing ? 'M7 7h10v10H7z' : 'M9 6l9 6-9 6z'} />
          </svg>
        </button>
        <For each={KNOBS}>
          {(knob) => (
            <Knob
              name={knob}
              value={props.knobs[knob]}
              onTurn={(value) => props.onTurn(knob, value)}
            />
          )}
        </For>
        <Meter reading={reading} />
      </div>
      <Keys
        range={props.range}
        keyboard={keyboard}
        fromClip={fromClip()}
        lowest={lowest()}
      />
    </main>
  )
}
