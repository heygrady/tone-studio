import {
  AudioContext,
  createAudioEffect,
  createAudioNode,
} from '@heygrady/solid-tone/primitives'
import { createCeiling, disposeNode, safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import { createMemo, onCleanup, Show } from 'solid-js'
import * as Tone from 'tone'
import { useConsole, useListed } from './ConsoleContext.js'
import { createStrip, type StripProps } from './strip.js'

/** Default brickwall DAC safety ceiling in dBFS. */
const DEFAULT_CEILING = -1
const MIN_CEILING = -24
const MAX_CEILING = 0

/** Clamp a ceiling prop to a finite dBFS range (`-24..0`). */
function normalizeCeiling(value: number | undefined): number {
  if (value === undefined || !Number.isFinite(value)) return DEFAULT_CEILING
  return Math.min(MAX_CEILING, Math.max(MIN_CEILING, value))
}

/** The names of the two places where the whole mix can be heard. */
export const MASTER = {
  /** Behind the fader, and before the ceiling: shows how hard the mix pushes */
  fader: 'master fader',
  /** What the speakers get */
  out: 'master',
} as const

const TAPE_CURVE_LEN = 512

/** Build a fixed 512-sample unity-gain soft-clipping tape saturation curve. */
const TAPE_CURVE = Float32Array.from({ length: TAPE_CURVE_LEN }, (_, i) => {
  const x = (i / (TAPE_CURVE_LEN - 1)) * 2 - 1
  return Math.tanh(x * 1.45) / 1.45
})

export interface MasterProps extends StripProps {
  /**
   * Zero-latency safety ceiling in dBFS (`-24..0`), or `false` to bypass the
   * ceiling (and optional limiter). Default `-1`.
   */
  ceiling?: number | false | undefined
  /**
   * When `true`, inserts a lookahead `Tone.Limiter(ceiling)` ahead of the
   * zero-latency ceiling for mastering/broadcast buses. Adds compressor
   * lookahead latency, so defaults to `false` for real-time playback.
   */
  limiter?: boolean | undefined
  /**
   * Optional subtle soft-clipping harmonic tape warmth (`0..1`) inserted right
   * ahead of the safety ceiling. When omitted, zero extra nodes are mounted.
   */
  tapeDrive?: number | undefined
}

/**
 * The last strip. Everything goes through it to the speakers, protected by a
 * zero-latency soft ceiling at `-1 dBFS` by default (with optional `tapeDrive`
 * warmth and `limiter` stage for mastering/broadcast buses).
 */
export function Master(props: MasterProps): JSX.Element {
  const ceiling = createMemo<number | false>(() =>
    props.ceiling === false ? false : normalizeCeiling(props.ceiling)
  )
  const numericCeiling = () => {
    const value = ceiling()
    return typeof value === 'number' ? value : DEFAULT_CEILING
  }
  const useLimiter = () => props.limiter === true
  const hasTape = () => props.tapeDrive !== undefined && props.tapeDrive > 0
  return (
    <Show when={ceiling() !== false} fallback={<BypassedFader {...props} />}>
      <CeilingStage ceiling={numericCeiling()}>
        <Show
          when={hasTape()}
          fallback={
            <Show when={useLimiter()} fallback={<Fader {...props} />}>
              <LimiterStage ceiling={numericCeiling()}>
                <Fader {...props} />
              </LimiterStage>
            </Show>
          }
        >
          <TapeStage drive={props.tapeDrive ?? 0}>
            <Show when={useLimiter()} fallback={<Fader {...props} />}>
              <LimiterStage ceiling={numericCeiling()}>
                <Fader {...props} />
              </LimiterStage>
            </Show>
          </TapeStage>
        </Show>
      </CeilingStage>
    </Show>
  )
}

const clamp01 = (value: number | undefined): number => {
  if (value === undefined || !Number.isFinite(value)) return 0
  return Math.min(1, Math.max(0, value))
}

function TapeStage(props: {
  drive: number
  children?: JSX.Element
}): JSX.Element {
  // Never reassign WaveShaperNode.curve (standardized-audio-context forbids it);
  // keep a single fixed unity-slope tape saturation curve and blend dry/wet
  // according to `props.drive` (0..1) so small-signal gain stays at 0.00 dB.
  const { instance: output, Provider: OutputProvider } = createAudioNode(
    {},
    { factory: () => new Tone.Gain(1) }
  )
  const input = new Tone.Gain(1)
  const dry = new Tone.Gain(1)
  const wet = new Tone.Gain(0)
  const shaper = new Tone.WaveShaper(TAPE_CURVE)

  input.chain(dry, output)
  input.chain(shaper, wet, output)

  onCleanup(() => {
    disposeNode(input)
    disposeNode(dry)
    disposeNode(wet)
    disposeNode(shaper)
  })

  createAudioEffect(
    () => clamp01(props.drive),
    (drive) => {
      safeRamp(dry.gain, 1 - drive, 0.04)
      safeRamp(wet.gain, drive, 0.04)
    }
  )

  return (
    <OutputProvider>
      <AudioContext value={input}>{props.children}</AudioContext>
    </OutputProvider>
  )
}

function CeilingStage(props: {
  ceiling: number
  children?: JSX.Element
}): JSX.Element {
  const { setOutputs } = useConsole()
  const { instance, Provider } = createAudioNode(props, {
    factory: ({ ceiling }) => createCeiling(ceiling),
  })
  useListed(() => MASTER.out, instance, setOutputs)
  return <Provider>{props.children}</Provider>
}

function LimiterStage(props: {
  ceiling: number
  children?: JSX.Element
}): JSX.Element {
  const { Provider } = createAudioNode(props, {
    factory: ({ ceiling }) => new Tone.Limiter(ceiling),
    sync: (node, { ceiling }) => {
      if (Number.isFinite(ceiling)) {
        node.threshold.value = ceiling
      }
    },
  })
  return <Provider>{props.children}</Provider>
}

function Fader(props: StripProps): JSX.Element {
  const { setOutputs } = useConsole()
  const { instance, Provider } = createStrip(props)
  useListed(() => MASTER.fader, instance, setOutputs)
  return <Provider>{props.children}</Provider>
}

function BypassedFader(props: StripProps): JSX.Element {
  const { setOutputs } = useConsole()
  const { instance, Provider } = createStrip(props)
  useListed(() => MASTER.fader, instance, setOutputs)
  useListed(() => MASTER.out, instance, setOutputs)
  return <Provider>{props.children}</Provider>
}
