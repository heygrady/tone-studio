import type { Accessor } from 'solid-js'
import { type TrackControl, TrackRegistry } from './TrackRegistry.js'

/**
 * Get direct control of a registered track. The accessor returns undefined
 * while the track is not mounted.
 *
 * @example
 * const leadTrack = useTrackControl(() => 'lead-track')
 * leadTrack()?.setMute(true)
 */
export function useTrackControl(
  id: Accessor<string>
): Accessor<TrackControl | undefined> {
  return () => {
    TrackRegistry.getVersion()
    return TrackRegistry.get(id())
  }
}
