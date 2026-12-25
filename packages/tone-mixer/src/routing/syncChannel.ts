import { safeRamp } from '@heygrady/tone-core/nodes'
import type * as Tone from 'tone'
import type { TrackProps } from './props.js'

/** Put the settings that are given on a channel. Volume and pan glide. */
export function syncChannel(
  channel: Tone.Channel,
  { volume, pan, mute, solo }: Partial<TrackProps>
): void {
  if (volume !== undefined) safeRamp(channel.volume, volume, 0.1)
  if (pan !== undefined) safeRamp(channel.pan, pan, 0.1)
  if (mute !== undefined) channel.mute = mute
  if (solo !== undefined) channel.solo = solo
}
