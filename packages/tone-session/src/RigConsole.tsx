import {
  Compressor,
  Filter,
  PingPongDelay,
  Reverb,
} from '@heygrady/solid-tone/components'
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
import type { PatchBay, Playable } from '@heygrady/tone-sequencer'
import type { JSX } from '@solidjs/web'
import { createMemo, createSignal, For, Show } from 'solid-js'
import type { ToneAudioNode } from 'tone'
import type { Rig } from './session.js'

/** Nothing lower than this goes into the reverb, in Hz. It would only be mud. */
const REVERB_FROM = 250
/** Gentle analog tape warmth roll-off on the master bus, in Hz. */
const TAPE_WARMTH_HZ = 14_500
/** 16 steps at the slowest tempo, in seconds. */
const LONGEST_DELAY = 6

export interface RigConsoleProps {
  /** The instruments, channels, groups, returns and master. */
  rig: Rig
  /** Beats per minute, for tempo-synced delay time. */
  tempo: number
  /** Where each instrument plugs in to receive MIDI. */
  patchBay: PatchBay
  /** Called when the reverb has made its room. Until then it is silent. */
  onReady?: (() => void) | undefined
  children?: JSX.Element
}

/**
 * The live room and the console, plugged together from a rig. Connects to
 * whatever audio node is around it.
 */
export function RigConsole(props: RigConsoleProps): JSX.Element {
  const [kick, setKick] = createSignal<ToneAudioNode>()

  const stepsToSeconds = (count: number) => (count * 60) / props.tempo / 4

  const partsIn = (group: string | undefined) =>
    PARTS.filter((part) => {
      const own = props.rig.parts[part]?.channel.group
      const known =
        own !== undefined && own in props.rig.groups ? own : undefined
      return props.rig.parts[part] !== undefined && known === group
    })

  const Strips = (own: { group?: string }): JSX.Element => (
    <For each={partsIn(own.group)}>{(part) => <Strip part={part} />}</For>
  )

  const Player = (own: {
    part: Part
    profile: ProfileName
    knobs: Knobs
  }): JSX.Element => {
    const plug = (instrument: Playable) =>
      props.patchBay.plug(own.part, instrument)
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
    <Show when={props.rig.parts[own.part]}>
      {(part) => {
        // The mix engineer moves a few of these at every step. The memo keeps
        // the fader out of it.
        const level = createMemo(() => part().channel.level)
        return (
          <Channel
            name={own.part}
            level={level()}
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
        )
      }}
    </Show>
  )

  return (
    <Console>
      <Master level={props.rig.master.level}>
        <Compressor threshold={-14} ratio={2.5} attack={0.02} release={0.18}>
          <Filter type="lowpass" frequency={TAPE_WARMTH_HZ} Q={0.5}>
            <Show when={props.rig.returns.reverb.decay} keyed>
              {(decay) => (
                <Reverb decay={decay} wet={1} onReady={() => props.onReady?.()}>
                  <Filter type="highpass" frequency={REVERB_FROM}>
                    <Return
                      name="reverb"
                      level={props.rig.returns.reverb.level}
                    />
                  </Filter>
                </Reverb>
              )}
            </Show>
            <Channel
              name="delay"
              level={props.rig.returns.delay.level}
              sends={{ reverb: props.rig.returns.delay.reverb }}
            >
              <PingPongDelay
                delayTime={stepsToSeconds(props.rig.returns.delay.steps)}
                maxDelay={LONGEST_DELAY}
                feedback={props.rig.returns.delay.feedback}
                wet={1}
              >
                <Return name="delay" />
              </PingPongDelay>
            </Channel>
            <For each={Object.keys(props.rig.groups)}>
              {(name) => (
                <Group name={name} level={props.rig.groups[name]?.level}>
                  <Strips group={name} />
                </Group>
              )}
            </For>
            <Strips />
          </Filter>
        </Compressor>
      </Master>
      {props.children}
    </Console>
  )
}
