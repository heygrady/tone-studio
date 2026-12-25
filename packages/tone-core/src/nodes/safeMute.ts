/**
 * Safe Mute/Unmute via Volume Ramping
 *
 * Mutes a channel by ramping volume to -Infinity over a short duration,
 * and unmutes by ramping back to the target volume. Prevents audible clicks
 * from instant boolean mute toggling (`channel.mute = true`).
 *
 * Pattern mirrors safeRamp.ts — uses cancelAndHoldAtTime + rampTo.
 */

import * as Tone from 'tone'

/**
 * Mute or unmute a Tone.Channel by ramping volume instead of toggling
 * the boolean `mute` property, which causes audible clicks.
 *
 * @param channel - The Tone.Channel to mute/unmute
 * @param muted - Whether the channel should be muted
 * @param targetVolume - The volume (in dB) to restore when unmuting
 * @param fadeTime - Duration of the fade in seconds (default 8ms)
 */
export function safeMute(
  channel: Tone.Channel,
  muted: boolean,
  targetVolume: number,
  fadeTime = 0.008
): void {
  channel.volume.cancelAndHoldAtTime(Tone.now())
  if (muted) {
    channel.volume.rampTo(-Infinity, fadeTime)
  } else {
    channel.volume.rampTo(targetVolume, fadeTime)
  }
}
