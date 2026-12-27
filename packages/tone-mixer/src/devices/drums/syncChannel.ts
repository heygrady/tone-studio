import { safeRamp } from '@heygrady/tone-core/nodes'
import type * as Tone from 'tone'
import type { DrumPadProps } from './types.js'

/** Put the settings that are given on a channel. Volume and pan glide. */
export function syncChannel(
  channel: Tone.Channel,
  { volume, pan }: Partial<DrumPadProps>
): void {
  if (volume !== undefined) safeRamp(channel.volume, volume, 0.1)
  if (pan !== undefined) safeRamp(channel.pan, pan, 0.1)
}
