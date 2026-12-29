/**
 * Safe Mute/Unmute via Volume Ramping
 *
 * Mutes a channel by ramping volume to `-100 dB` over a short duration via
 * `safeRamp`, and unmutes by ramping back to the finite target volume.
 * Prevents audible clicks and avoids `RangeError` on non-finite values.
 */

import type * as Tone from 'tone'
import { safeRamp } from './safeRamp.js'

const MUTE_FLOOR_DB = -100

/**
 * Mute or unmute a `Tone.Channel` by smoothly ramping volume via `safeRamp`
 * instead of toggling the boolean `mute` property.
 */
export function safeMute(
  channel: Tone.Channel,
  muted: boolean,
  targetVolume: number,
  fadeTime = 0.008
): void {
  const safeTarget = Number.isFinite(targetVolume) ? targetVolume : 0
  const safeFade = Number.isFinite(fadeTime) && fadeTime >= 0 ? fadeTime : 0.008
  safeRamp(channel.volume, muted ? MUTE_FLOOR_DB : safeTarget, safeFade)
}
