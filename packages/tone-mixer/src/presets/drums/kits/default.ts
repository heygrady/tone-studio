import type { DrumKitPreset } from '../../types.js'

/**
 * Default drum kit using GM-style MIDI note mapping.
 *
 * Maps standard drum MIDI notes to preset IDs from the drum catalog.
 * The selection balances a versatile starting kit for synthwave/chillwave:
 * miami kick, linn snare + clap, closed/open/pedal hihats, rack/floor toms,
 * crash + ride cymbals, and shaker.
 *
 * GM note assignments:
 *   35/36 = kick, 38/40 = snare/rim, 39 = clap
 *   42 = closed hat, 44 = pedal hat, 46 = open hat
 *   41/43 = floor tom, 45/47 = rack tom
 *   49 = crash, 51 = ride, 70 = shaker
 */
export const drumKitDefault: DrumKitPreset = {
  id: 'drums.kit.default',
  name: 'Default Kit',
  pads: {
    '35': 'drums.kick.miami',
    '36': 'drums.kick.miami',
    '38': 'drums.snare.linn',
    '39': 'drums.snare.clap',
    '40': 'drums.snare.rim',
    '41': 'drums.tom.floor',
    '42': 'drums.hihat.closed',
    '43': 'drums.tom.floor',
    '44': 'drums.hihat.pedal',
    '45': 'drums.tom.rack',
    '46': 'drums.hihat.open',
    '47': 'drums.tom.rack',
    '49': 'drums.cymbal.crash',
    '51': 'drums.cymbal.ride',
    '70': 'drums.cymbal.shaker',
  },
}
