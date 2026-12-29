import { type Part, STEPS_PER_BAR } from '@heygrady/tone-midi'
import {
  type BarInspection,
  type DjTransitionStyle,
  type SectionRole,
  sectionRoleCategory,
} from '@heygrady/tone-song'
import type { Rig, SoundMoods } from './session.js'

/** How far `brightness` moves the knob `tone`, from one end to the other. */
const TONE_REACH = 0.4
/** How far `energy` moves the knob `color`. */
const COLOR_REACH = 0.2
/** How far `space` moves what goes to the reverb and the delay, in dB. */
const SEND_REACH = 10
/** Maximum 8-bar arp filter sweep opening, in knob units. */
const ARP_PHRASE_SWEEP = 0.1
/** Phrase-end reverb/delay throw boost on lead & chords, in dB. */
const PHRASE_END_THROW_DB = 2
/** Final bar threshold inside an 8-bar phrase (bar 8 = 7/8 = 0.875). */
const PHRASE_END_THRESHOLD = 0.875

/**
 * Normalized position (`0..1`) within a repeating phrase (default 8 bars),
 * for performed filter sweeps and phrase-end reverb/delay throws.
 */
export const phrasePhaseAt = (step: number, phraseBars = 8): number => {
  const bars = phraseBars > 0 ? phraseBars : 8
  const span = bars * STEPS_PER_BAR
  return (((step % span) + span) % span) / span
}

const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value))
const between0And1 = (value: number) => clamp(value, 0, 1)
const clampDb = (value: number) => clamp(value, -60, 12)
const smoothstep = (edge0: number, edge1: number, x: number): number => {
  if (edge0 === edge1) return x >= edge1 ? 1 : 0
  const t = between0And1((x - edge0) / (edge1 - edge0))
  return t * t * (3 - 2 * t)
}

const NOTE_SEMITONE: Readonly<Record<string, number>> = {
  C: 0,
  'C#': 1,
  Db: 1,
  D: 2,
  'D#': 3,
  Eb: 3,
  E: 4,
  F: 5,
  'F#': 6,
  Gb: 6,
  G: 7,
  'G#': 8,
  Ab: 8,
  A: 9,
  'A#': 10,
  Bb: 10,
  B: 11,
}

/**
 * Resolve a musical tonic name (e.g. `'A'`, `'C'`, `'F#'`, `'Eb'`) to its
 * sub-bass root MIDI note folded into `E1..D#2` (`28..39`) and frequency in Hz
 * (`41.2..77.8 Hz`) for key-tracked EQ and key-locked ear-candy DSP.
 */
export function tonicSubHzFromKey(root: string): {
  readonly rootMidi: number
  readonly tonicHz: number
} {
  const token = root.trim().split(/\s+/)[0] ?? 'A'
  const pc = NOTE_SEMITONE[token] ?? 9
  const offset = (pc - 4 + 12) % 12
  const rootMidi = 28 + offset
  const tonicHz = 440 * 2 ** ((rootMidi - 69) / 12)
  return { rootMidi, tonicHz }
}

/** Piecewise-linear curve over `energy` in [0, 1], guaranteed 0 dB at 0.5. */
function curve(
  energy: number,
  at0: number,
  atMidLow: number,
  at1: number
): number {
  const e = between0And1(energy)
  if (e === 0.5) return 0
  if (e < 0.35) return at0 + ((atMidLow - at0) * e) / 0.35
  if (e < 0.5) return atMidLow * ((0.5 - e) / 0.15)
  return at1 * ((e - 0.5) / 0.5)
}

/**
 * Dedicated drum energy curve (0 dB at 0.5):
 * - Below 0.15: steep ambient/menu withdrawal (`-18 dB` at 0, `-11 dB` at 0.10, `-7.5 dB` at 0.15).
 * - Musical range 0.25..1.0: tight studio-realistic dynamics (`-3.5 dB` at 0.25,
 *   `-2.0 dB` at 0.35, `0 dB` at 0.50, `+0.5 dB` at 1.0) so drums stay locked
 *   with the band on low-energy warmups/space-prog and never drown melodic stems
 *   on high-energy peak/disco/outrun sections.
 */
function drumsCurve(energy: number): number {
  const e = between0And1(energy)
  if (e === 0.5) return 0
  if (e < 0.15) return -18 + (10.5 * e) / 0.15
  if (e < 0.25) return -7.5 + (4.0 * (e - 0.15)) / 0.1
  if (e < 0.35) return -3.5 + (1.5 * (e - 0.25)) / 0.1
  if (e < 0.5) return -2.0 * ((0.5 - e) / 0.15)
  return 0.5 * ((e - 0.5) / 0.5)
}

/**
 * Vertical stem layering in dB as a function of `energy` (0 dB at 0.5).
 *
 * - Ambient/menu (0–0.15): withdraws drums while keeping chords, sub-bass and
 *   gentle arp warm and present.
 * - Musical range (0.25–1.0): keeps drums locked in the pocket (`-3.5..+0.5 dB`)
 *   while bringing lead, arp, and bass forward with energy.
 */
function stemOffsetDb(part: Part, energy: number): number {
  switch (part) {
    case 'drums':
      return drumsCurve(energy)
    case 'lead':
      return curve(energy, -6, -2.5, 2)
    case 'arp':
      return curve(energy, -3, -1, 1.5)
    case 'bass':
      return curve(energy, -1.5, -0.5, 1)
    case 'chords':
      return curve(energy, 2.5, 1, 0.5)
    case 'effects':
      return 0
  }
}

/**
 * Loudness compensation on the master bus (0 dB at 0.5) so calm/ambient moods
 * remain cohesive with peak combat without clipping at high energy.
 */
function masterCompensationDb(energy: number): number {
  return curve(energy, 2.5, 1, -2)
}

/** What an instrument and its channel have in common, whatever plays. */
type Settings = Pick<
  NonNullable<Rig['parts'][keyof Rig['parts']]>,
  'knobs' | 'channel'
>

/** Active DJ transition crossfade automation passed into `MixEngineer`. */
export interface MixTransitionState {
  readonly style: DjTransitionStyle
  /** Normalized progress `0..1` across the final 2-4 bars before `switchBar`. */
  readonly progress: number
}

/** Arrangement spotlight state derived from the current bar's active parts. */
export interface MixSpotlight {
  readonly leadActive: boolean
  readonly bassSolo: boolean
  readonly drumBreak: boolean
  readonly sectionKind?: SectionRole | undefined
  /** Normalized `0..1` tension ramp across the final 2 bars of a build section. */
  readonly buildTension?: number | undefined
}

/** Derive arrangement spotlight flags and intra-song build tension from a bar plan. */
export function spotlightFromPlan(
  plan: BarInspection | undefined,
  barFrac = 0
): MixSpotlight | undefined {
  if (plan === undefined) return undefined
  const leadActive = plan.patterns.lead !== undefined
  const bassActive = plan.patterns.bass !== undefined
  const chordsActive = plan.patterns.chords !== undefined
  const drumsActive = plan.patterns.drums !== undefined
  const isBuild = plan.sectionRole === 'build'
  const buildPos = plan.barInSection + barFrac
  const buildTension =
    isBuild && plan.sectionBars >= 2 && buildPos >= plan.sectionBars - 2
      ? Math.min(1, Math.max(0, (buildPos - (plan.sectionBars - 2)) / 2))
      : undefined
  return {
    leadActive,
    bassSolo: bassActive && !leadActive && !chordsActive,
    drumBreak: drumsActive && !bassActive && !leadActive && !chordsActive,
    ...(plan.sectionRole !== undefined && {
      sectionKind: plan.sectionRole,
    }),
    ...(buildTension !== undefined && { buildTension }),
  }
}

/** Context passed to a `MixEngineer` on every step. */
export interface MixContext {
  readonly moods?: SoundMoods | undefined
  readonly phrasePhase?: number | undefined
  readonly transition?: MixTransitionState | undefined
  /** True while the lead voice is active so chords/arp yield a clarity pocket. */
  readonly leadActive?: boolean | undefined
  /** Live arrangement spotlight context for solo/break/section automation. */
  readonly spotlight?: MixSpotlight | undefined
  /** Active song tonic frequency folded into `41..82 Hz` for key-tracked ConsoleEq. */
  readonly tonicHz?: number | undefined
}

/**
 * A pluggable mix engineer: transforms a base `Rig` for the current musical
 * moment (live moods and phrase position) without mutating the original rig.
 */
export type MixEngineer = (rig: Rig, context: MixContext) => Rig

/** Tuning parameters for `createMixEngineer`. */
export interface MixEngineerConfig {
  /** How far `brightness` moves `tone` across 0..1. Default `0.4`. */
  readonly toneReach?: number | undefined
  /** How far `energy` moves `color` across 0..1. Default `0.2`. */
  readonly colorReach?: number | undefined
  /** How far `space` moves reverb/delay sends, in dB. Default `10`. */
  readonly sendReach?: number | undefined
  /** Maximum 8-bar arp filter sweep opening. Default `0.1`. */
  readonly arpPhraseSweep?: number | undefined
  /** Final-bar reverb/delay throw boost on lead & chords, in dB. Default `2`. */
  readonly phraseEndThrowDb?: number | undefined
  /** Normalized phrase position where the throw begins. Default `0.875`. */
  readonly phraseEndThreshold?: number | undefined
  /** Custom per-part vertical stem layering curve in dB. */
  readonly stemOffset?: ((part: Part, energy: number) => number) | undefined
  /** Custom master loudness compensation curve in dB. */
  readonly masterCompensation?: ((energy: number) => number) | undefined
}

/**
 * Create a pluggable `MixEngineer` with optional custom curve parameters.
 * Omitting `config` produces the calibrated default studio mix engineer.
 */
export function createMixEngineer(config: MixEngineerConfig = {}): MixEngineer {
  const toneReach = config.toneReach ?? TONE_REACH
  const colorReach = config.colorReach ?? COLOR_REACH
  const sendReach = config.sendReach ?? SEND_REACH
  const arpPhraseSweep = config.arpPhraseSweep ?? ARP_PHRASE_SWEEP
  const phraseEndThrowDb = config.phraseEndThrowDb ?? PHRASE_END_THROW_DB
  const phraseEndThreshold = config.phraseEndThreshold ?? PHRASE_END_THRESHOLD
  const stemOffset = config.stemOffset ?? stemOffsetDb
  const masterCompensation = config.masterCompensation ?? masterCompensationDb

  return (
    rig,
    { moods, phrasePhase, transition, leadActive, spotlight, tonicHz }
  ) => {
    if (
      moods === undefined &&
      phrasePhase === undefined &&
      transition === undefined &&
      leadActive === undefined &&
      spotlight === undefined &&
      tonicHz === undefined
    ) {
      return rig
    }
    const tone = moods === undefined ? 0 : (moods.brightness - 0.5) * toneReach
    const color = moods === undefined ? 0 : (moods.energy - 0.5) * colorReach
    const space = moods === undefined ? 0 : (moods.space - 0.5) * sendReach
    const masterDelta =
      moods === undefined ? 0 : masterCompensation(moods.energy)

    const phase =
      phrasePhase === undefined ? undefined : between0And1(phrasePhase)
    // Smooth 8-bar arp filter sweep: opens gently across bars 1..8 and eases
    // back to 0 right before beat 1 of the next phrase.
    const arpToneLift =
      phase === undefined
        ? 0
        : phase < 0.95
          ? (phase / 0.95) * arpPhraseSweep
          : ((1 - phase) / 0.05) * arpPhraseSweep
    // Musical phrase-tail delay throw on cadence/rest windows (bar 4 breath + bar 8 end).
    const isPhraseEnd = phase !== undefined && phase >= phraseEndThreshold
    const isMidBreath = phase !== undefined && phase >= 0.4375 && phase < 0.5
    const throwSend = isPhraseEnd ? phraseEndThrowDb : 0
    const leadDelayThrow = isPhraseEnd ? 3.5 : isMidBreath ? 2.5 : 0
    const arpDelayThrow = isPhraseEnd ? 1.5 : 0

    // Smooth S-curve Verse restraint and Chorus lift (zero step discontinuities,
    // exact 0 at energy === 0.50).
    const chorusLift =
      moods === undefined ? 0 : smoothstep(0.58, 0.72, moods.energy)
    const verseRestraint =
      moods === undefined ? 0 : smoothstep(0.5, 0.42, moods.energy)
    const pocketActive = leadActive === true || spotlight?.leadActive === true
    const bassSoloActive = spotlight?.bassSolo === true
    const drumBreakActive = spotlight?.drumBreak === true
    const sectionKind = spotlight?.sectionKind
    const roleCategory =
      sectionKind !== undefined ? sectionRoleCategory(sectionKind) : undefined
    const isTensionSection = sectionKind === 'build'
    const isPreChorusSection = sectionKind === 'pre-chorus'
    const isSoloSection = sectionKind === 'solo'
    const isRepriseSection = sectionKind === 'reprise'
    const isBloomSection = sectionKind === 'peak' || isRepriseSection
    const isBridgeSection = roleCategory === 'contrast'
    const isCinematicSpaceSection =
      sectionKind === 'overture' || sectionKind === 'coda'
    const buildTension =
      isTensionSection && spotlight?.buildTension !== undefined
        ? between0And1(spotlight.buildTension)
        : 0

    const tProg =
      transition === undefined ? 0 : between0And1(transition.progress)
    const tStyle = transition?.style
    const dryBass = rig.mixPolicy?.dryBass ?? true
    const allowBuildHpfSweep = rig.mixPolicy?.allowBuildHpfSweep ?? true
    const allowTransitionFx = rig.mixPolicy?.allowTransitionFx ?? true

    const turn = <T extends Settings>(
      part: Part,
      own: T | undefined
    ): T | undefined => {
      if (own === undefined) return undefined
      const { knobs, channel } = own
      const { reverb, plate, delay } = channel.sends
      let levelDelta = moods === undefined ? 0 : stemOffset(part, moods.energy)
      let partTone = tone + (part === 'arp' ? arpToneLift : 0)
      // Keep tight plate warm on grooves while Hall blooms wider as space rises.
      // Keep bass bone-dry unless mixPolicy explicitly opts out (`dryBass: false`).
      const isBass = part === 'bass'
      const keepDry = isBass && dryBass
      let partReverbSend = keepDry
        ? 0
        : space + (part === 'lead' || part === 'chords' ? throwSend : 0)
      let partPlateSend = keepDry
        ? 0
        : space * 0.45 +
          (part === 'lead' || part === 'chords' ? throwSend * 0.5 : 0)
      let partDelaySend = keepDry
        ? 0
        : part === 'lead'
          ? space + leadDelayThrow
          : part === 'arp'
            ? space + arpDelayThrow
            : partReverbSend

      // Clarity pocket: yield chords/arp subtly while lead is active.
      if (pocketActive) {
        if (part === 'chords') levelDelta -= 1.5
        if (part === 'arp') levelDelta -= 1
      }
      // Spotlight automation: lean into bass solos and dry/punch drum breaks.
      let nextColor = color
      let nextGrit = channel.grit
      let nextCrush = channel.crush
      if (isBass && bassSoloActive) {
        levelDelta += 1.5
        partTone += 0.1
        nextColor += 0.15
        nextGrit = 0.75
      }
      if (part === 'drums' && drumBreakActive) {
        partReverbSend -= 3
        nextCrush = 0.45
      }
      // Smooth Verse restraint -> Chorus hero lead presence, bass/chord/arp bite & drum punch.
      if (part === 'lead') {
        if (chorusLift > 0) {
          levelDelta += 0.4 * chorusLift
          if (toneReach > 0) partTone += 0.06 * chorusLift
        } else if (verseRestraint > 0) {
          levelDelta -= 1.2 * verseRestraint
          if (toneReach > 0) partTone -= 0.06 * verseRestraint
        }
      }
      if (isBass && chorusLift > 0) {
        if (toneReach > 0) partTone += 0.06 * chorusLift
      }
      if (part === 'chords' && chorusLift > 0) {
        if (toneReach > 0) partTone += 0.05 * chorusLift
      }
      if (part === 'arp' && chorusLift > 0) {
        if (toneReach > 0) partTone += 0.05 * chorusLift
      }
      if (part === 'drums' && chorusLift > 0) {
        partPlateSend += 1.5 * chorusLift
        if (toneReach > 0) partTone += 0.08 * chorusLift
      }

      let nextInserts = channel.inserts
      let nextEq = channel.eq
      // Key-track low-mid ConsoleEq carve centers around the active tonic's harmonic series.
      if (
        tonicHz !== undefined &&
        Number.isFinite(tonicHz) &&
        tonicHz > 0 &&
        nextEq !== undefined
      ) {
        if (isBass) {
          nextEq = {
            ...nextEq,
            midHz: Math.round(clamp(tonicHz * 4, 220, 420)),
          }
        } else if (part === 'chords') {
          nextEq = {
            ...nextEq,
            midHz: Math.round(clamp(tonicHz * 4.5, 240, 440)),
          }
        } else if (part === 'arp') {
          nextEq = {
            ...nextEq,
            midHz: Math.round(clamp(tonicHz * 5, 280, 480)),
          }
        }
      }
      if (isTensionSection) {
        if (part === 'chords' && nextInserts !== undefined) {
          nextInserts = nextInserts.map((ins) =>
            ins.type === 'chorus'
              ? { ...ins, wet: clamp(ins.wet - 0.08, 0, 1) }
              : ins
          )
        }
        if (isBass) {
          nextEq = {
            ...nextEq,
            lowDb: clamp((nextEq?.lowDb ?? 0) - 1.5, -12, 12),
          }
        }
        // Intra-song pre-drop HPF + wash tension sweep across the final 2 build bars.
        if (
          allowBuildHpfSweep &&
          buildTension > 0 &&
          !(tStyle === 'riser-drop' && tProg > 0)
        ) {
          if (!keepDry) {
            partReverbSend += 2.5 * buildTension
          }
          if (part === 'drums') {
            const sweepHz = Math.round(20 * 14 ** buildTension)
            const rest = (nextInserts ?? []).filter(
              (ins) => ins.type !== 'highpass'
            )
            nextInserts = [
              ...rest,
              { type: 'highpass', frequency: sweepHz, Q: 0.85 },
            ]
          }
        }
      } else if (isPreChorusSection) {
        // Gentle tension lift without harsh EDM build HPF sweep.
        if (isBass) {
          nextEq = {
            ...nextEq,
            lowDb: clamp((nextEq?.lowDb ?? 0) - 0.8, -12, 12),
          }
        }
        if (part === 'lead' || part === 'arp') {
          nextEq = {
            ...nextEq,
            highDb: clamp((nextEq?.highDb ?? 0) + 0.5, -12, 12),
          }
        }
      } else if (isSoloSection) {
        // Dedicated solo spotlight: hero lead steps forward with wider delay throw
        // while chords & arp tuck gently to keep the solo pocket crystal clear.
        if (part === 'lead') {
          levelDelta += 1.0
          if (!keepDry) partDelaySend += 2.0
          nextEq = {
            ...nextEq,
            highDb: clamp((nextEq?.highDb ?? 0) + 1.0, -12, 12),
          }
        } else if (part === 'chords') {
          levelDelta -= 1.2
        } else if (part === 'arp') {
          levelDelta -= 1.0
        }
      } else if (isBloomSection) {
        if (part === 'chords' && nextInserts !== undefined) {
          nextInserts = nextInserts.map((ins) =>
            ins.type === 'chorus'
              ? { ...ins, wet: clamp(ins.wet + 0.06, 0, 1) }
              : ins
          )
        }
        if (part === 'drums' || part === 'lead') {
          nextEq = {
            ...nextEq,
            highDb: clamp((nextEq?.highDb ?? 0) + 1.5, -12, 12),
          }
        } else if (part === 'chords' || part === 'arp') {
          nextEq = {
            ...nextEq,
            highDb: clamp((nextEq?.highDb ?? 0) + 1, -12, 12),
          }
        }
        if (isRepriseSection && !keepDry) {
          // Nostalgic reprise bloom with lush wider Hall tail than peak.
          partReverbSend += 2.0
        }
      } else if (isBridgeSection) {
        // Subtle stereo width & color shift for harmonic contrast across modulated bridges.
        if (
          (part === 'chords' || part === 'arp') &&
          nextInserts !== undefined
        ) {
          nextInserts = nextInserts.map((ins) =>
            ins.type === 'chorus'
              ? { ...ins, wet: clamp(ins.wet + 0.04, 0, 1) }
              : ins
          )
        }
        if (part === 'lead' || part === 'chords') {
          nextEq = {
            ...nextEq,
            highDb: clamp((nextEq?.highDb ?? 0) + 0.5, -12, 12),
          }
        }
      } else if (isCinematicSpaceSection) {
        // Wide cinematic space for overture/coda and warm tail decay on coda (never HPF build sweep).
        if (!keepDry) {
          partReverbSend += 2.0
        }
        if (sectionKind === 'coda' && (part === 'chords' || part === 'arp')) {
          nextEq = {
            ...nextEq,
            highDb: clamp((nextEq?.highDb ?? 0) - 0.5, -12, 12),
          }
        }
      }
      if (allowTransitionFx && tStyle !== undefined && tProg > 0) {
        if (tStyle === 'bass-swap') {
          const rawSwap = Math.max(0, (tProg - 0.5) * 2)
          const swap = rawSwap * rawSwap * (3 - 2 * rawSwap)
          if (isBass) levelDelta -= 10 * swap
          if (part === 'drums') levelDelta -= 3 * swap
        } else if (tStyle === 'filter-wash') {
          if (part === 'chords' || part === 'arp') partTone -= 0.25 * tProg
          if (!keepDry) {
            partReverbSend += 4 * tProg
            partPlateSend -= 2 * tProg
            partDelaySend += 4 * tProg
          }
        } else if (tStyle === 'ambient-bridge') {
          if (part === 'drums') levelDelta -= 8 * tProg
          if (!keepDry) {
            partReverbSend += 5 * tProg
            partPlateSend -= 2 * tProg
          }
        } else if (tStyle === 'riser-drop') {
          partTone += 0.12 * tProg
          if (!keepDry) partDelaySend += 2.5 * tProg
          if (part === 'drums') {
            // Classic DJ HPF buildup sweep using the permanent ChannelFxRack slot.
            const sweepHz = Math.round(20 * 21 ** tProg)
            const rest = (channel.inserts ?? []).filter(
              (ins) => ins.type !== 'highpass'
            )
            nextInserts = [
              ...rest,
              { type: 'highpass', frequency: sweepHz, Q: 0.9 },
            ]
          } else if (isBass && tProg > 0.5) {
            // Gentle sub HPF pull (20 -> 180 Hz) in the final half so the drop hits harder.
            const pull = (tProg - 0.5) * 2
            const existing = (channel.inserts ?? []).find(
              (ins) => ins.type === 'highpass'
            )
            const baseHz =
              existing !== undefined && 'frequency' in existing
                ? existing.frequency
                : 20
            const sweepHz = Math.max(baseHz, Math.round(20 * 9 ** pull))
            const rest = (channel.inserts ?? []).filter(
              (ins) => ins.type !== 'highpass'
            )
            nextInserts = [
              ...rest,
              { type: 'highpass', frequency: sweepHz, Q: 0.7 },
            ]
          }
        }
      }

      return {
        ...own,
        knobs: {
          ...knobs,
          tone: between0And1(knobs.tone + partTone),
          color: between0And1(knobs.color + nextColor),
        },
        channel: {
          ...channel,
          ...(nextEq !== undefined && { eq: nextEq }),
          ...(nextGrit !== undefined && { grit: nextGrit }),
          ...(nextCrush !== undefined && { crush: nextCrush }),
          ...(nextInserts !== undefined && { inserts: nextInserts }),
          level:
            levelDelta === 0
              ? channel.level
              : clampDb(channel.level + levelDelta),
          sends: {
            ...(reverb !== undefined && {
              reverb: clampDb(reverb + partReverbSend),
            }),
            ...(plate !== undefined && {
              plate: clampDb(plate + partPlateSend),
            }),
            ...(delay !== undefined && {
              delay: clampDb(delay + partDelaySend),
            }),
          },
        },
      }
    }

    const { drums, bass, chords, arp, lead, effects } = rig.parts
    const nextLayers =
      rig.layers === undefined
        ? undefined
        : Object.fromEntries(
            Object.entries(rig.layers).flatMap(([name, layer]) => {
              const turned = turn(layer.role, layer)
              return turned === undefined ? [] : [[name, turned]]
            })
          )
    return {
      ...rig,
      parts: {
        drums: turn('drums', drums),
        bass: turn('bass', bass),
        chords: turn('chords', chords),
        arp: turn('arp', arp),
        lead: turn('lead', lead),
        effects: turn('effects', effects),
      },
      ...(nextLayers !== undefined && { layers: nextLayers }),
      master: {
        ...rig.master,
        level:
          masterDelta === 0
            ? rig.master.level
            : clampDb(rig.master.level + masterDelta),
      },
    }
  }
}

/** The calibrated default studio mix engineer. */
export const defaultMixEngineer: MixEngineer = createMixEngineer()

/** Input for `resolveBarMixState`, shared by live `<Soundtrack>` and offline calibration. */
export interface BarMixStateInput {
  readonly moods: SoundMoods
  /** Fractional or integer step index (e.g. `bar * STEPS_PER_BAR`). */
  readonly step: number
  readonly plan?: BarInspection | undefined
  readonly transition?: MixTransitionState | undefined
  /** Active tonic root note name (e.g. `'A'`, `'F#'`, `'A minor'`). */
  readonly tonicRoot?: string | undefined
  readonly mixEngineer?: MixEngineer | undefined
}

/** Resolved bar-level mix state returned by `resolveBarMixState`. */
export interface ResolvedBarMixState {
  readonly rig: Rig
  readonly spotlight?: MixSpotlight | undefined
  readonly phrasePhase: number
  readonly rootMidi?: number | undefined
  readonly tonicHz?: number | undefined
}

/**
 * Pure bar-level mix state resolver shared between live `<Soundtrack>` and
 * offline `@heygrady/tone-analyst` calibration so both apply identical
 * spotlight, phrase-phase, key-tracked tonicHz, and `defaultMixEngineer` curves.
 */
export function resolveBarMixState(
  rig: Rig,
  input: BarMixStateInput
): ResolvedBarMixState {
  const bar = input.step / STEPS_PER_BAR
  const barFrac = bar - Math.floor(bar)
  const spotlight = spotlightFromPlan(input.plan, barFrac)
  const phraseBars =
    input.plan !== undefined &&
    input.plan.sectionBars > 0 &&
    input.plan.sectionBars <= 4
      ? 4
      : 8
  const phrasePhase = phrasePhaseAt(input.step, phraseBars)
  const tonic =
    input.tonicRoot !== undefined
      ? tonicSubHzFromKey(input.tonicRoot)
      : undefined
  const engineer = input.mixEngineer ?? defaultMixEngineer
  const mixed = engineer(rig, {
    moods: input.moods,
    phrasePhase,
    ...(tonic !== undefined && { tonicHz: tonic.tonicHz }),
    ...(input.transition !== undefined && { transition: input.transition }),
    ...(spotlight !== undefined && { spotlight }),
  })
  return {
    rig: mixed,
    ...(spotlight !== undefined && { spotlight }),
    phrasePhase,
    ...(tonic !== undefined && {
      rootMidi: tonic.rootMidi,
      tonicHz: tonic.tonicHz,
    }),
  }
}

/**
 * The mix engineer: the only one who turns knobs while music plays. Moods of 0.5
 * leave everything as the rig has it. Optional `phrasePhase` (0..1 across an
 * 8-bar phrase) adds a subtle arp filter sweep and phrase-end send throw.
 */
export function turnKnobs(
  rig: Rig,
  moods: SoundMoods | undefined,
  phrasePhase?: number
): Rig {
  return defaultMixEngineer(rig, { moods, phrasePhase })
}

/** The moods at a step, on the way from one bar to the next. */
export function moodsAt(
  moods: readonly SoundMoods[] | undefined,
  step: number
): SoundMoods | undefined {
  const bar = step / STEPS_PER_BAR
  const from = moods?.[Math.min(Math.floor(bar), moods.length - 1)]
  const to = moods?.[Math.floor(bar) + 1] ?? from
  if (from === undefined || to === undefined) return undefined
  const mix = (mood: keyof SoundMoods) =>
    from[mood] + (to[mood] - from[mood]) * (bar % 1)
  return {
    energy: mix('energy'),
    brightness: mix('brightness'),
    space: mix('space'),
  }
}
