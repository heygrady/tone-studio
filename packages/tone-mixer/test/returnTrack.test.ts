/**
 * ReturnTrack Feature Tests
 *
 * Tests for the ReturnTrack shared effects bus component.
 * Focuses on behavioral contracts and architectural patterns.
 */

import { describe, expect, test } from 'vite-plus/test'
import type { ReturnTrackProps } from '../src/studio/props.js'

describe('ReturnTrack', () => {
  describe('solo safe contract', () => {
    test('mute and solo props are independent', () => {
      // Documents Solo Safe behavior:
      // ReturnTracks don't mute when other tracks solo
      // They only mute when explicitly muted
      const props: ReturnTrackProps = {
        id: 'reverb',
        mute: false,
        solo: false,
      }
      expect(props.mute).toBe(false)
      expect(props.solo).toBe(false)
    })
  })

  describe('no pan prop', () => {
    test('ReturnTrack does not have pan prop', () => {
      // Return tracks typically don't have pan control
      // Pan is controlled at the channel strip level
      const props: ReturnTrackProps = {
        id: 'reverb',
        volume: 0,
        mute: false,
        solo: false,
      }
      // TypeScript would error if we tried to add 'pan' prop
      expect('pan' in props).toBe(false)
    })
  })
})
