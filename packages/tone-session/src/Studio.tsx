import { Reverb } from '@heygrady/solid-tone/components'
import { type Part, PARTS } from '@heygrady/tone-midi'
import {
  Channel,
  Console,
  Ducker,
  Group,
  Master,
  Return,
} from '@heygrady/tone-mixer'
import { DrumMachine, Synth } from '@heygrady/tone-rack'
import {
  isDrumMachine,
  type Knobs,
  type ProfileName,
  type SynthName,
} from '@heygrady/tone-rack/profiles'
import {
  Clock,
  createPatchBay,
  type Playable,
  Sequencer,
} from '@heygrady/tone-sequencer'
import type { JSX } from '@solidjs/web'
import { createContext, createSignal, For, Show, useContext } from 'solid-js'
import type { ToneAudioNode } from 'tone'
import type { Session } from './session.js'

export interface StudioProps {
  /** The music and the equipment. A change is heard at once */
  session: Session
  /** Whether the clips play. Keys can be played at any time */
  playing?: boolean | undefined
  /** Start the clips again at the end. Default true */
  loop?: boolean | undefined
  /** Called when the reverb has made its room. Until then it is silent */
  onReady?: (() => void) | undefined
  children?: JSX.Element
}

const PatchBayContext = createContext<Playable>()

/** Where a keyboard inside the studio sends its MIDI. */
export const usePatchBay = (): Playable => useContext(PatchBayContext)

/**
 * Every box of the studio, plugged together as a session says. It connects to
 * what is around it: the speakers of an `AudioRoot`, or a tape machine.
 *
 * What is inside it can use `usePatchBay` to play, and `useConsole` to measure.
 */
export function Studio(props: StudioProps): JSX.Element {
  const patchBay = createPatchBay()
  const rig = () => props.session.rig
  const [kick, setKick] = createSignal<ToneAudioNode>()

  const partsIn = (group: string | undefined) =>
    PARTS.filter((part) => {
      const own = rig().parts[part]?.channel.group
      const known = own !== undefined && own in rig().groups ? own : undefined
      return rig().parts[part] !== undefined && known === group
    })

  const Strips = (own: { group?: string }): JSX.Element => (
    <For each={partsIn(own.group)}>{(part) => <Strip part={part} />}</For>
  )

  const Player = (own: {
    part: Part
    profile: ProfileName
    knobs: Knobs
  }): JSX.Element => {
    const plug = (instrument: Playable) => patchBay.plug(own.part, instrument)
    return (
      <Show
        when={isDrumMachine(own.profile) && own.profile}
        fallback={
          <Synth
            profile={own.profile as SynthName}
            knobs={own.knobs}
            plug={plug}
          />
        }
      >
        {(profile) => (
          <DrumMachine
            profile={profile()}
            knobs={own.knobs}
            plug={plug}
            trigger={(node) => {
              setKick(() => node)
              return () => setKick(undefined)
            }}
          />
        )}
      </Show>
    )
  }

  const Strip = (own: { part: Part }): JSX.Element => (
    <Show when={rig().parts[own.part]}>
      {(part) => (
        <Channel
          name={own.part}
          level={part().channel.level}
          pan={part().channel.pan}
          mute={part().channel.mute}
          sends={part().channel.sends}
        >
          <Ducker depth={part().channel.duck} by={kick()}>
            <Show when={part().profile} keyed>
              {(profile) => (
                <Player
                  part={own.part}
                  profile={profile}
                  knobs={part().knobs}
                />
              )}
            </Show>
          </Ducker>
        </Channel>
      )}
    </Show>
  )

  return (
    <PatchBayContext value={patchBay}>
      <Console>
        <Clock tempo={props.session.tempo} playing={props.playing} />
        <Master level={rig().master.level}>
          <Show when={rig().returns.reverb.decay} keyed>
            {(decay) => (
              <Reverb decay={decay} wet={1} onReady={() => props.onReady?.()}>
                <Return name="reverb" level={rig().returns.reverb.level} />
              </Reverb>
            )}
          </Show>
          <For each={Object.keys(rig().groups)}>
            {(name) => (
              <Group name={name} level={rig().groups[name]?.level}>
                <Strips group={name} />
              </Group>
            )}
          </For>
          <Strips />
        </Master>
        <Sequencer
          clips={props.session.clips}
          to={patchBay}
          loop={props.loop}
        />
        {props.children}
      </Console>
    </PatchBayContext>
  )
}
