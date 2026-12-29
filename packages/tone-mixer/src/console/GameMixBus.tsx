import {
  connect,
  createAudioEffect,
  createAudioNode,
} from '@heygrady/solid-tone/primitives'
import { disposeNode, safeRamp } from '@heygrady/tone-core/nodes'
import type { JSX } from '@solidjs/web'
import { onCleanup } from 'solid-js'
import * as Tone from 'tone'
import { PauseMuffle } from './PauseMuffle.js'

const DEFAULT_DUCK_DEPTH_DB = 5
const DEFAULT_DUCK_ATTACK_SEC = 0.008
const DEFAULT_DUCK_RELEASE_SEC = 0.28
const DEFAULT_DUCK_THRESHOLD = 0.08
const CLAMP_CURVE_LEN = 256

/** Fixed `[0, 1]` waveshaper curve bounding sidechain detector output safely. */
const CLAMP_01_CURVE = Float32Array.from(
  { length: CLAMP_CURVE_LEN },
  (_, i) => {
    const x = (i / (CLAMP_CURVE_LEN - 1)) * 2 - 1
    return x <= 0 ? 0 : Math.min(1, x)
  }
)

const clampPositive = (
  value: number | undefined,
  fallback: number,
  min: number,
  max: number
): number => {
  if (value === undefined || !Number.isFinite(value)) return fallback
  return Math.max(min, Math.min(max, value))
}

export interface GameMixBusProps {
  /** When `true`, smoothly muffles music without stopping or resetting the track. */
  paused?: boolean | undefined
  /** Pause muffle LPF cutoff in Hz. Default `650`. */
  pauseCutoffHz?: number | undefined
  /** Pause muffle gain trim in dB. Default `-5`. */
  pauseAttenuationDb?: number | undefined
  /** Pause muffle glide time in seconds. Default `0.18`. */
  pauseGlideSeconds?: number | undefined
  /**
   * Optional pre-fader transient SFX bus (e.g. lasers, explosions — separate
   * from continuous loops like thrusters) driving fast-attack/slow-release
   * sidechain ducking on the music bus.
   */
  duckBy?: Tone.ToneAudioNode | undefined
  /** Maximum ducking depth in dB. Default `5`. */
  duckDepthDb?: number | undefined
  /** Fast attack smoothing in seconds. Default `0.008` (8 ms). */
  duckAttack?: number | undefined
  /** Smooth release smoothing in seconds. Default `0.28` (280 ms). */
  duckRelease?: number | undefined
  /** Sidechain sensitivity threshold (linear RMS). Default `0.08`. */
  duckThreshold?: number | undefined
  children?: JSX.Element
}

/**
 * Reusable game-audio music bus combining:
 * 1. `<PauseMuffle>` for non-destructive pause muffling (`20 kHz -> 650 Hz`, `0 -> -5 dB`).
 * 2. Fast-attack (`8 ms`) / slow-release (`280 ms`) transient SFX sidechain
 *    ducking via a bounded dual-follower detector (zero curve reassignment,
 *    zero node churn).
 */
export function GameMixBus(props: GameMixBusProps): JSX.Element {
  const { instance: duckGain, Provider: DuckProvider } = createAudioNode(
    {},
    { factory: () => new Tone.Gain(1) }
  )

  // Dual-follower asymmetric detector: fast (8ms) catches transients on frame 1;
  // slow (280ms) holds smooth release without sluggish 600ms pumping.
  const sidechainIn = new Tone.Gain(1)
  const fastFollower = new Tone.Follower({ smoothing: DEFAULT_DUCK_ATTACK_SEC })
  const slowFollower = new Tone.Follower({
    smoothing: DEFAULT_DUCK_RELEASE_SEC,
  })
  // Scale by 0.5 / threshold because fast + slow followers sum additively into sensitivity.
  const sensitivity = new Tone.Gain(0.5 / DEFAULT_DUCK_THRESHOLD)
  const clamp01 = new Tone.WaveShaper(CLAMP_01_CURVE)
  const depthScale = new Tone.Gain(0)

  sidechainIn.connect(fastFollower)
  sidechainIn.connect(slowFollower)
  fastFollower.connect(sensitivity)
  slowFollower.connect(sensitivity)
  sensitivity.chain(clamp01, depthScale)
  depthScale.connect(duckGain.gain)

  onCleanup(() => {
    disposeNode(sidechainIn)
    disposeNode(fastFollower)
    disposeNode(slowFollower)
    disposeNode(sensitivity)
    disposeNode(clamp01)
    disposeNode(depthScale)
  })

  createAudioEffect(
    () => props.duckBy,
    (by) => by && connect(by, sidechainIn)
  )

  createAudioEffect(
    () => ({
      depthDb: clampPositive(props.duckDepthDb, DEFAULT_DUCK_DEPTH_DB, 0, 24),
      threshold: clampPositive(
        props.duckThreshold,
        DEFAULT_DUCK_THRESHOLD,
        0.005,
        1
      ),
      attack: clampPositive(
        props.duckAttack,
        DEFAULT_DUCK_ATTACK_SEC,
        0.001,
        0.2
      ),
      release: clampPositive(
        props.duckRelease,
        DEFAULT_DUCK_RELEASE_SEC,
        0.02,
        2
      ),
    }),
    ({ depthDb, threshold, attack, release }) => {
      fastFollower.smoothing = attack
      slowFollower.smoothing = release
      safeRamp(sensitivity.gain, 0.5 / threshold, 0.04)
      safeRamp(depthScale.gain, Tone.dbToGain(-depthDb) - 1, 0.04)
    }
  )

  return (
    <DuckProvider>
      <PauseMuffle
        paused={props.paused === true}
        cutoffHz={props.pauseCutoffHz}
        attenuationDb={props.pauseAttenuationDb}
        glideSeconds={props.pauseGlideSeconds}
      >
        {props.children}
      </PauseMuffle>
    </DuckProvider>
  )
}
