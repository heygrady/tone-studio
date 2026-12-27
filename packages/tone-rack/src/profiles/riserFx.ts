import type { EffectsProfile } from './types.js'

/** MIDI notes for one-shot cinematic transition effects. */
export const EFFECT_NOTES = {
  /** Deep cinematic sub-boom drop impact */
  boom: 48,
  /** 2-bar filtered white-noise riser sweep */
  riser: 60,
  /** 1-bar reverse-cymbal swell */
  swell: 62,
} as const

export type EffectVoice = keyof typeof EFFECT_NOTES

/**
 * Cinematic transition FX: sub-boom drop impact, 2-bar noise riser sweep, and
 * 1-bar reverse-cymbal swell.
 */
export const riserFx: EffectsProfile = {
  kind: 'effects',
  description:
    'Cinematic transition FX: 2-bar noise riser, reverse-cymbal swell, and sub-boom drop.',
  range: [EFFECT_NOTES.boom, EFFECT_NOTES.swell],
  level: -8,
}
