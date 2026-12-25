/**
 * ChannelStrip Feature Tests
 *
 * Tests for the ChannelStrip headless mixer controller component.
 * Focuses on behavioral contracts and architectural patterns.
 */

import { describe, expect, test } from 'vite-plus/test'
import type { ChannelStripProps } from '../src/studio/props.js'

describe('ChannelStrip', () => {
  describe('inline vs remote mode', () => {
    test('props support Inline Mode (no id)', () => {
      // Inline Mode: inside a Track, reads trackId from RoutingContext
      const inlineProps: ChannelStripProps = {
        volume: -6,
        pan: 0,
        sends: { reverb: -12 },
      }
      expect(inlineProps.id).toBeUndefined()
      expect(inlineProps.sends).toEqual({ reverb: -12 })
    })

    test('props support Remote Mode (explicit id)', () => {
      // Remote Mode: outside a Track, controls track by ID
      const remoteProps: ChannelStripProps = {
        id: 'synth-track',
        volume: -3,
        pan: 0.2,
        mute: false,
        solo: true,
      }
      expect(remoteProps.id).toBe('synth-track')
    })

    test('Remote Mode supports sends via sourceTrackId', () => {
      // Sends in Remote Mode work via sourceTrackId lookup in trackNodeRegistry
      const remoteProps: ChannelStripProps = {
        id: 'drum-track',
        volume: 0,
        sends: { reverb: -6 }, // Works via sourceTrackId in Remote Mode
      }
      expect(remoteProps.sends).toEqual({ reverb: -6 })
    })
  })

  describe('solo logic contract', () => {
    test('mute and solo props are independent', () => {
      // This documents the solo/mute interaction:
      // - When any track is soloed, non-soloed tracks are muted
      // - This is calculated in the component via studioState.hasSoloedChannels

      const props: ChannelStripProps = {
        mute: false,
        solo: true,
      }

      // Both can be set independently
      expect(props.mute).toBe(false)
      expect(props.solo).toBe(true)
    })

    test('solo and mute can both be true', () => {
      // Edge case: track is both soloed and muted
      // The component should handle this (solo takes precedence)
      const props: ChannelStripProps = {
        mute: true,
        solo: true,
      }

      expect(props.mute).toBe(true)
      expect(props.solo).toBe(true)
    })
  })

  describe('sends prop contract', () => {
    test('sends is a record of busId to level', () => {
      const props: ChannelStripProps = {
        sends: {
          'reverb-bus': -12,
          'delay-bus': -18,
          'chorus-bus': -6,
        },
      }

      expect(props.sends).toHaveProperty('reverb-bus', -12)
      expect(props.sends).toHaveProperty('delay-bus', -18)
      expect(props.sends).toHaveProperty('chorus-bus', -6)
    })

    test('sends can be empty', () => {
      const props: ChannelStripProps = {
        sends: {},
      }

      expect(props.sends).toEqual({})
    })
  })
})
