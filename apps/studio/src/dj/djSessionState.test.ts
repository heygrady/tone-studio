import { describe, expect, it } from 'vite-plus/test'
import {
  buildDjSearchParams,
  normalizeMutedParts,
  parseMuteParam,
  parseSoloParam,
} from './djSessionState.js'

describe('djSessionState URL helpers', () => {
  it('normalizes, deduplicates, and sorts muted parts', () => {
    expect(
      normalizeMutedParts(['lead', ' chords ', 'arp', 'lead', ''])
    ).toEqual(['arp', 'chords', 'lead'])
    expect(parseMuteParam('lead,chords,arp,chords')).toEqual([
      'arp',
      'chords',
      'lead',
    ])
    expect(parseMuteParam('')).toEqual([])
    expect(parseMuteParam(null)).toEqual([])
  })

  it('parses solo param cleanly', () => {
    expect(parseSoloParam('bass')).toBe('bass')
    expect(parseSoloParam(' effects ')).toBe('effects')
    expect(parseSoloParam('   ')).toBeNull()
    expect(parseSoloParam(null)).toBeNull()
  })

  it('serializes bars=auto, sorted mute, and solo into URL search params', () => {
    const params = buildDjSearchParams(
      '',
      'french-disco',
      'radio-99',
      4,
      48,
      true,
      {
        variableLength: true,
        mutedParts: ['lead', 'chords', 'arp', 'lead'],
        soloPart: 'bass',
      }
    )
    expect(params.get('station')).toBe('french-disco')
    expect(params.get('seed')).toBe('radio-99')
    expect(params.get('track')).toBe('4')
    expect(params.get('bars')).toBe('auto')
    expect(params.get('drift')).toBe('1')
    expect(params.get('mute')).toBe('arp,chords,lead')
    expect(params.get('solo')).toBe('bass')
  })

  it('omits mute and solo when empty/null and writes numeric bars when fixed', () => {
    const params = buildDjSearchParams(
      '?mute=arp&solo=drums',
      'space-prog',
      'radio-7',
      2,
      64,
      false,
      {
        variableLength: false,
        mutedParts: [],
        soloPart: null,
      }
    )
    expect(params.get('bars')).toBe('64')
    expect(params.get('drift')).toBe('0')
    expect(params.has('mute')).toBe(false)
    expect(params.has('solo')).toBe(false)
  })
})
