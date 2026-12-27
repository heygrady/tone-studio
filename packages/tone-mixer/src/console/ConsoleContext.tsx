import type { JSX } from '@solidjs/web'
import {
  type Accessor,
  createContext,
  createEffect,
  createSignal,
  useContext,
} from 'solid-js'
import type { ToneAudioNode } from 'tone'

type Nodes = ReadonlyMap<string, ToneAudioNode>

export interface ConsoleValue {
  /** Where sends arrive, by the name of the return */
  returns: Accessor<Nodes>
  /** What leaves each strip, by its name. For meters and the tape machine */
  outputs: Accessor<Nodes>
  setReturns: (change: (nodes: Nodes) => Nodes) => void
  setOutputs: (change: (nodes: Nodes) => Nodes) => void
}

const ConsoleContext = createContext<ConsoleValue>()

/** The mixing desk. Its strips find each other by name, wherever they are in it. */
export function Console(props: { children: JSX.Element }): JSX.Element {
  const [returns, setReturns] = createSignal<Nodes>(new Map())
  const [outputs, setOutputs] = createSignal<Nodes>(new Map())
  return (
    <ConsoleContext value={{ returns, outputs, setReturns, setOutputs }}>
      {props.children}
    </ConsoleContext>
  )
}

/** The console around the calling component. */
export const useConsole = (): ConsoleValue => useContext(ConsoleContext)

/** List a node under a name for as long as the calling component lives. */
export function useListed(
  name: Accessor<string>,
  node: ToneAudioNode,
  change: ConsoleValue['setOutputs']
): void {
  createEffect(name, (own) => {
    change((nodes) => new Map(nodes).set(own, node))
    return () =>
      change((nodes) => {
        const rest = new Map(nodes)
        if (rest.get(own) === node) rest.delete(own)
        return rest
      })
  })
}
