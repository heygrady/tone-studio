import { createAudioNode } from '@heygrady/solid-tone/primitives'
import type { JSX } from '@solidjs/web'
import { createMemo } from 'solid-js'
import * as Tone from 'tone'
import {
  crossfaderToDeckGains,
  DEFAULT_DECK_STATE,
  type DualDeckMixState,
} from './choreography.js'
import { DeckIsolator } from './DeckIsolator.js'

export interface DeckMixerProps {
  /** Equal-power crossfader (`-1` = Deck A, `0` = center, `+1` = Deck B). Ignored when `state` is provided. */
  crossfader?: number | undefined
  /** Explicit per-deck isolator, Color FX filter, and fader state (e.g. from `computeDeckTransition`). */
  state?: DualDeckMixState | undefined
  /** Deck A audio subtree. */
  renderDeckA?: (() => JSX.Element) | undefined
  /** Deck B audio subtree. */
  renderDeckB?: (() => JSX.Element) | undefined
}

/**
 * Dual-deck DJ mixer mounting permanent `<DeckIsolator>` strips for Deck A and
 * Deck B summing cleanly into an equal-power master bus with zero teardown churn.
 */
export function DeckMixer(props: DeckMixerProps): JSX.Element {
  const { Provider: BusProvider } = createAudioNode(
    {},
    { factory: () => new Tone.Gain(1) }
  )

  const resolved = createMemo((): DualDeckMixState => {
    if (props.state !== undefined) return props.state
    const gains = crossfaderToDeckGains(props.crossfader ?? 0)
    return {
      deckA: { ...DEFAULT_DECK_STATE, gain: gains.deckA },
      deckB: { ...DEFAULT_DECK_STATE, gain: gains.deckB },
    }
  })

  return (
    <BusProvider>
      <DeckIsolator
        low={resolved().deckA.low}
        mid={resolved().deckA.mid}
        high={resolved().deckA.high}
        colorFilter={resolved().deckA.colorFilter}
        gain={resolved().deckA.gain}
      >
        {props.renderDeckA?.()}
      </DeckIsolator>
      <DeckIsolator
        low={resolved().deckB.low}
        mid={resolved().deckB.mid}
        high={resolved().deckB.high}
        colorFilter={resolved().deckB.colorFilter}
        gain={resolved().deckB.gain}
      >
        {props.renderDeckB?.()}
      </DeckIsolator>
    </BusProvider>
  )
}
