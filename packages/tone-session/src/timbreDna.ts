import { Rng } from '@heygrady/tone-math'
import { CAST_POOLS } from '@heygrady/tone-rack/profiles'
import type { Seed } from '@heygrady/tone-song'
import type { Rig } from './session.js'

const clamp = (value: number, low: number, high: number): number =>
  Math.min(high, Math.max(low, value))

/** Deterministic per-song drum room character presets. */
export const DRUM_ROOM_ARCHETYPES = [
  'dry-tight',
  'vintage-plate',
  'big-80s-hall',
] as const
export type DrumRoomArchetype = (typeof DRUM_ROOM_ARCHETYPES)[number]

/** Select a deterministic drum room archetype from a song seed. */
export function selectDrumRoom(seed: Seed): DrumRoomArchetype {
  const rng = new Rng(`drum-room:${seed}`)
  return (
    DRUM_ROOM_ARCHETYPES[
      Math.floor(rng.next() * DRUM_ROOM_ARCHETYPES.length)
    ] ?? 'vintage-plate'
  )
}

type CastPart = keyof typeof CAST_POOLS

const GENRE_CAST_POOLS: readonly Readonly<
  Record<CastPart, readonly string[]>
>[] = [
  {
    drums: ['linndrum', 'tr-909'],
    bass: ['slap-bass', 'moog-bass'],
    chords: ['rhodes-suitcase', 'cinema-strings'],
    arp: ['funk-strat', 'funk-clav'],
    lead: ['disco-organ', 'analog-brass'],
  },
  {
    drums: ['cinema-drums', 'gated-80s'],
    bass: ['moog-bass', 'sub-drone'],
    chords: ['hammond-b3', 'farfisa-prog', 'hybrid-strings'],
    arp: ['pink-arp-guitar', 'nylon-pluck'],
    lead: ['gilmour-lead', 'cs80-sweep'],
  },
]

function resolveCastPool(part: CastPart, profile: string): readonly string[] {
  for (const genrePool of GENRE_CAST_POOLS) {
    if (genrePool[part].includes(profile)) return genrePool[part]
  }
  return CAST_POOLS[part]
}

function maybeRotateProfile<T extends { profile: string }>(
  part: CastPart,
  own: T | undefined,
  rng: Rng,
  scale: number
): T | undefined {
  if (own === undefined) return undefined
  const pool = resolveCastPool(part, own.profile)
  if (scale < 0.65 || !pool.includes(own.profile)) return own
  // ~50% of seeds deterministically cast a sibling voice for variety while
  // keeping channel level, inserts, and panning strictly intact.
  const rotateRoll = rng.next()
  const pickRoll = rng.next()
  if (rotateRoll < 0.5) return own
  const siblings = pool.filter((name) => name !== own.profile)
  const chosen = siblings[Math.floor(pickRoll * siblings.length)]
  if (chosen === undefined) return own
  return { ...own, profile: chosen }
}

/**
 * Produces a deterministic, strictly bounded per-song timbral fingerprint and
 * compatible Instrument Cast rotation from a base `Rig` and `Seed`. Keeps
 * `master.level`, `drums` & `bass` channel levels, and `drums` & `bass` center
 * panning (`0`) untouched so LUFS and low-end mono focus remain rock-solid.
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
  const stageRng = new Rng(`stereo-stage:${seed}`)
  const rawLeadPan = rig.parts.lead?.channel.pan ?? 0
  const leadStagePan = clamp(
    rawLeadPan * (1 - scale) + (stageRng.next() * 2 - 1) * 0.28 * scale,
    -0.28,
    0.28
  )

  type PartConfig = Pick<
    NonNullable<Rig['parts'][keyof Rig['parts']]>,
    'knobs' | 'channel'
  >

  const mutatePart = <T extends PartConfig>(
    name: keyof Rig['parts'],
    own: T | undefined
  ): T | undefined => {
    if (own === undefined) return undefined
    const { knobs, channel } = own
    const { reverb, plate, delay } = channel.sends

    // Give lead true per-song stereo staging across L / center / R (-0.28..+0.28),
    // counter-pan arp onto the opposite side (0.46..0.64), and gently counter-stage
    // chords (±0.08) unless rig.mixPolicy opts out (`counterPanArp: false`).
    const counterPanArp = rig.mixPolicy?.counterPanArp ?? true
    const dryBass = rig.mixPolicy?.dryBass ?? true
    let nextPan = channel.pan
    if (name === 'arp' && counterPanArp) {
      const arpSide = leadStagePan < 0 ? 1 : -1
      const arpMag = clamp(
        Math.abs(channel.pan || 0.55) + jitter(0.12),
        0.46,
        0.64
      )
      nextPan = arpSide * arpMag
    } else if (name === 'lead') {
      nextPan = leadStagePan
    } else if (name === 'chords') {
      nextPan = clamp(channel.pan + jitter(0.08), -0.12, 0.12)
    }

    const nextInserts =
      name === 'chords' && channel.inserts !== undefined
        ? channel.inserts.map((ins) =>
            ins.type === 'chorus'
              ? { ...ins, wet: clamp(ins.wet + jitter(0.05), 0.05, 0.45) }
              : ins
          )
        : channel.inserts

    // Complementary Hall <-> Plate shift per song seed so room feel breathes
    // smoothly with zero ConvolverNode rebuilds (broader range for lead/drums).
    const roomReach = name === 'drums' ? 3.5 : name === 'lead' ? 3.0 : 2.0
    const delayReach = name === 'lead' ? 2.5 : 1.5
    let reverbShift = reverb !== undefined ? jitter(roomReach) : 0
    let plateShift = -reverbShift
    if (name === 'drums' && reverb !== undefined) {
      const archetype = selectDrumRoom(seed)
      if (archetype === 'dry-tight') {
        reverbShift = -3.5 * scale
        plateShift = -2.5 * scale
      } else if (archetype === 'vintage-plate') {
        reverbShift = -2.0 * scale
        plateShift = 3.0 * scale
      } else {
        reverbShift = 3.5 * scale
        plateShift = -1.5 * scale
      }
    }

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
        ...(nextInserts !== undefined && { inserts: nextInserts }),
        pan: nextPan,
        // Keep bass bone-dry unless rig.mixPolicy opts out (`dryBass: false`).
        sends:
          name === 'bass' && dryBass
            ? {}
            : {
                ...(reverb !== undefined && {
                  reverb: clamp(reverb + reverbShift, -60, 12),
                  plate: clamp((plate ?? reverb - 4) + plateShift, -60, 12),
                }),
                ...(reverb === undefined &&
                  plate !== undefined && {
                    plate: clamp(plate + jitter(1.5), -60, 12),
                  }),
                ...(delay !== undefined && {
                  delay: clamp(delay + jitter(delayReach), -60, 12),
                }),
              },
      },
    }
  }

  const { drums, bass, chords, arp, lead, effects } = rig.parts
  const mutatedDrums = mutatePart('drums', drums)
  const mutatedBass = mutatePart('bass', bass)
  const mutatedChords = mutatePart('chords', chords)
  const mutatedArp = mutatePart('arp', arp)
  const mutatedLead = mutatePart('lead', lead)
  const mutatedEffects = mutatePart('effects', effects)
  const castRng = new Rng(`timbre-cast:${seed}`)
  const nextLayers =
    rig.layers === undefined
      ? undefined
      : Object.fromEntries(
          Object.entries(rig.layers)
            .toSorted(([a], [b]) => a.localeCompare(b))
            .flatMap(([name, layer]) => {
              const mutated = mutatePart(layer.role, layer)
              if (mutated === undefined) return []
              const rotated =
                layer.role === 'effects'
                  ? mutated
                  : maybeRotateProfile(layer.role, mutated, castRng, scale)
              return rotated === undefined ? [] : [[name, rotated]]
            })
        )
  return {
    ...rig,
    parts: {
      drums: maybeRotateProfile('drums', mutatedDrums, castRng, scale),
      bass: maybeRotateProfile('bass', mutatedBass, castRng, scale),
      chords: maybeRotateProfile('chords', mutatedChords, castRng, scale),
      arp: maybeRotateProfile('arp', mutatedArp, castRng, scale),
      lead: maybeRotateProfile('lead', mutatedLead, castRng, scale),
      effects: mutatedEffects,
    },
    ...(nextLayers !== undefined && { layers: nextLayers }),
    returns: {
      // Permanent Console mounts <Reverb> once, so keep decay stable here;
      // room-size feel varies per song via per-part reverb send trim above.
      reverb: rig.returns.reverb,
      delay: {
        ...rig.returns.delay,
        feedback: clamp(rig.returns.delay.feedback + jitter(0.05), 0.2, 0.42),
      },
    },
  }
}
