import { Rng } from '@heygrady/tone-math'
import type { Seed } from '@heygrady/tone-song'
import type { Rig } from './session.js'

const clamp = (value: number, low: number, high: number): number =>
  Math.min(high, Math.max(low, value))

/** Interchangeable synthwave bass voices rotated deterministically at high DNA strength. */
const INTERCHANGEABLE_BASS = ['fm-bass', 'moog-bass', 'sh101-bass'] as const
type InterchangeableBass = (typeof INTERCHANGEABLE_BASS)[number]

const isInterchangeableBass = (
  profile: string
): profile is InterchangeableBass =>
  (INTERCHANGEABLE_BASS as readonly string[]).includes(profile)

/**
 * Produces a deterministic, strictly bounded per-song timbral fingerprint from
 * a base `Rig` and `Seed`. Keeps `master.level`, `drums` & `bass` channel
 * levels, and `drums` & `bass` center panning (`0`) untouched so LUFS and
 * low-end mono focus remain rock-solid while every track on an album sounds
 * subtly distinct.
 *
 * @param rig - Base studio rig
 * @param seed - Song seed or `${sheetName}:${seed}` key
 * @param strength - Mutation scale in `0..1` (default `1`; `0` returns `rig` unchanged)
 */
export function mutateRig(rig: Rig, seed: Seed, strength = 1): Rig {
  const scale = clamp(strength, 0, 1)
  if (scale === 0) return rig

  const rng = new Rng(`timbre-dna:${seed}`)
  const jitter = (reach: number) => (rng.next() * 2 - 1) * reach * scale

  type PartConfig = NonNullable<Rig['parts'][keyof Rig['parts']]>

  const mutatePart = <T extends PartConfig>(
    name: keyof Rig['parts'],
    own: T | undefined
  ): T | undefined => {
    if (own === undefined) return undefined
    const { knobs, channel } = own
    const { reverb, delay } = channel.sends

    const panReach = name === 'arp' ? 0.12 : name === 'lead' ? 0.08 : 0
    const nextPan =
      panReach > 0 ? clamp(channel.pan + jitter(panReach), -1, 1) : channel.pan

    return {
      ...own,
      knobs: {
        ...knobs,
        tone: clamp(knobs.tone + jitter(0.08), 0, 1),
        decay: clamp(knobs.decay + jitter(0.06), 0, 1),
        color: clamp(knobs.color + jitter(0.08), 0, 1),
      },
      channel: {
        ...channel,
        pan: nextPan,
        sends: {
          ...(reverb !== undefined && {
            reverb: clamp(reverb + jitter(1.5), -60, 12),
          }),
          ...(delay !== undefined && {
            delay: clamp(delay + jitter(1.5), -60, 12),
          }),
        },
      },
    }
  }

  const { drums, bass, chords, arp, lead, effects } = rig.parts
  const mutatedBass = mutatePart('bass', bass)
  let finalBass = mutatedBass
  if (
    scale >= 0.7 &&
    mutatedBass !== undefined &&
    isInterchangeableBass(mutatedBass.profile)
  ) {
    // ~50% of seeds deterministically rotate to a sibling bass synth voice
    // so consecutive generated songs vary in bass timbre as well as pattern.
    const rotateRoll = rng.next()
    const pickRoll = rng.next()
    if (rotateRoll >= 0.5) {
      const siblings = INTERCHANGEABLE_BASS.filter(
        (name) => name !== mutatedBass.profile
      )
      const chosen = siblings[Math.floor(pickRoll * siblings.length)]
      if (chosen !== undefined) {
        finalBass = { ...mutatedBass, profile: chosen }
      }
    }
  }
  const nextLayers =
    rig.layers === undefined
      ? undefined
      : Object.fromEntries(
          Object.entries(rig.layers)
            .toSorted(([a], [b]) => a.localeCompare(b))
            .flatMap(([name, layer]) => {
              const mutated = mutatePart(layer.role, layer)
              return mutated === undefined ? [] : [[name, mutated]]
            })
        )
  return {
    ...rig,
    parts: {
      drums: mutatePart('drums', drums),
      bass: finalBass,
      chords: mutatePart('chords', chords),
      arp: mutatePart('arp', arp),
      lead: mutatePart('lead', lead),
      effects: mutatePart('effects', effects),
    },
    ...(nextLayers !== undefined && { layers: nextLayers }),
    returns: {
      reverb: {
        ...rig.returns.reverb,
        decay: clamp(rig.returns.reverb.decay + jitter(0.45), 1.6, 4.2),
      },
      delay: {
        ...rig.returns.delay,
        feedback: clamp(rig.returns.delay.feedback + jitter(0.05), 0.2, 0.42),
      },
    },
  }
}
