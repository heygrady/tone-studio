import {
  AudioContext,
  connect,
  createAudioEffect,
  createAudioNode,
} from '@heygrady/solid-tone/primitives'
import { safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import { createEffect, createMemo, For } from 'solid-js'
import * as Tone from 'tone'
import { useConsole, useListed } from './ConsoleContext.js'
import { createStrip, type StripProps } from './strip.js'

export interface ChannelProps extends StripProps {
  /** The sound it is for, such as `bass` */
  name: string
  /** Solo-in-Place: when any channel is soloed, non-soloed channels mute */
  solo?: boolean | undefined
  /** Solo-safe aux/return channel: never auto-muted when another channel is soloed. */
  soloSafe?: boolean | undefined
  /** How much of it goes to each return, in dB, by the name of the return */
  sends?: Readonly<Record<string, number | undefined>> | undefined
}

/**
 * One strip for one sound: level, pan, mute, solo and sends. The sends come
 * after the fader, so a quieter sound also gets less reverb.
 *
 * @example
 * ```tsx
 * <Channel name="bass" level={-6} sends={{ reverb: -20 }}>
 *   <Synth />
 * </Channel>
 * ```
 */
const sameList = (a: readonly string[], b: readonly string[]): boolean =>
  a.length === b.length && a.every((item, i) => item === b[i])

export function Channel(props: ChannelProps): JSX.Element {
  const { setOutputs, setSoloed, hasSolo, soloed } = useConsole()
  createEffect(
    () => ({ name: props.name, isSolo: props.solo ?? false }),
    ({ name, isSolo }) => {
      if (!isSolo) return
      setSoloed((prev) => new Set(prev).add(name))
      return () =>
        setSoloed((prev) => {
          if (!prev.has(name)) return prev
          const next = new Set(prev)
          next.delete(name)
          return next
        })
    }
  )
  const effectiveMute = createMemo(() => {
    if (props.soloSafe === true) return props.mute ?? false
    if (hasSolo()) return !soloed().has(props.name)
    return props.mute ?? false
  })
  const { instance, Provider } = createStrip({
    get level() {
      return props.level
    },
    get pan() {
      return props.pan
    },
    get mute() {
      return effectiveMute()
    },
  })
  useListed(() => props.name, instance, setOutputs)

  // Keep mounted <Send> nodes key-stable across rig swaps: once a return send
  // is created, omitting it from `props.sends` ramps it to -Infinity dB instead
  // of tearing down and reconnecting its Tone.Gain node.
  const seenSends = new Set<string>()
  const sendNames = createMemo(
    () => {
      for (const name of Object.keys(props.sends ?? {})) {
        seenSends.add(name)
      }
      return [...seenSends]
    },
    { equals: sameList }
  )

  return (
    <>
      <Provider>{props.children}</Provider>
      {/* It connects by itself, and not to what is around the channel. */}
      <AudioContext value={null}>
        <For each={sendNames()}>
          {(name) => (
            <Send
              from={instance}
              to={name}
              level={props.sends?.[name] ?? -Infinity}
            />
          )}
        </For>
      </AudioContext>
    </>
  )
}

interface SendProps {
  from: Tone.ToneAudioNode
  to: string
  level: number
}

function Send(props: SendProps): JSX.Element {
  const { returns } = useConsole()
  const target = createMemo(() => returns().get(props.to))
  let lastLevel: number | undefined
  const { instance } = createAudioNode(props, {
    factory: () => new Tone.Gain(0),
    sync: (node, { level }) => {
      if (level === lastLevel) return
      lastLevel = level
      safeRamp(node.gain, Tone.dbToGain(level), 0.05)
    },
  })
  createAudioEffect(
    () => props.from,
    (from) => connect(from, instance)
  )
  createAudioEffect(target, (node) => node && connect(instance, node))
  return null
}
