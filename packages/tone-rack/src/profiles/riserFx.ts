import type { EffectsProfile } from './types.js'

/** MIDI notes for one-shot cinematic transition effects. */
export const EFFECT_NOTES = {
  /** Deep cinematic key-locked sub-boom drop impact */
  boom: 48,
  /** Layered cinematic punch + wide metallic impact */
  impact: 50,
  /** 2-bar filtered white-noise riser sweep */
  riser: 60,
  /** 1-bar reverse-cymbal swell */
  swell: 62,
  /** 2-bar falling filtered noise wash on chorus/drop entry */
  downlifter: 64,
} as const

export type EffectVoice = keyof typeof EFFECT_NOTES

/**
 * Cinematic transition FX: key-locked sub-boom, layered impact, 2-bar noise
 * riser, 1-bar reverse-cymbal swell, and 2-bar downlifter wash.
 */
export const riserFx: EffectsProfile = {
  kind: 'effects',
  description:
    'Cinematic transition FX: key-locked sub-boom, impact, 2-bar riser, reverse-cymbal swell, and downlifter.',
  range: [EFFECT_NOTES.boom, EFFECT_NOTES.downlifter],
  level: -8,
}
