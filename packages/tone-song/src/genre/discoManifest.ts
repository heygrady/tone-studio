import { discoLibrary } from './discoLibrary.js'
import { SYNTHWAVE_METER, SYNTHWAVE_ROLE_GRAPH } from './synthwaveManifest.js'
import type {
  GenreManifest,
  InstrumentCast,
  MixProfile,
  ReferenceTarget,
} from './types.js'

/** Sophisticated Disco / French House mix & master profile (open 18.5 kHz air, light 0.08 tape drive). */
export const DISCO_MIX_PROFILE: MixProfile = {
  id: 'disco',
  master: {
    ceilingDb: -1,
    tapeDrive: 0.08,
    warmthLowpassHz: 18_500,
    compressor: {
      thresholdDb: -15,
      ratio: 2.2,
      attackSec: 0.015,
      releaseSec: 0.14,
    },
    reverbHighpassHz: 220,
  },
  spatial: {
    drums: { panRange: [0, 0] },
    bass: { panRange: [0, 0] },
    chords: { panRange: [-0.15, 0.15] },
    lead: { panRange: [0.15, 0.35] },
    arp: { panRange: [-0.55, -0.3], counterPanTo: 'lead' },
    effects: { panRange: [-0.35, 0.35] },
  },
  energyCurves: {
    drums: [-2, 0, 1.4],
    bass: [-1.8, 0, 1.2],
    chords: [-1.5, 0, 0.8],
    arp: [-2.5, 0, 1.5],
    lead: [-2, 0, 1.6],
    effects: [-4, 0, 1],
  },
  allowBuildHpfSweep: true,
  allowTransitionFx: true,
  defaultDuckerDepthDb: 4.0,
  roomArchetypes: ['tight-studio', 'neon-plate'],
}

/** Pure-synth Disco / French House instrument cast targeting Wave A cores & pedals. */
export const DISCO_CAST: InstrumentCast = {
  id: 'disco',
  pools: {
    drums: ['linndrum', 'tr-909'],
    bass: ['slap-bass', 'moog-bass'],
    chords: ['rhodes-suitcase', 'cinema-strings'],
    arp: ['funk-strat', 'funk-clav'],
    lead: ['disco-organ', 'analog-brass'],
    effects: ['riser-fx'],
  },
  defaults: {
    drums: 'linndrum',
    bass: 'slap-bass',
    chords: 'rhodes-suitcase',
    arp: 'funk-strat',
    lead: 'disco-organ',
    effects: 'riser-fx',
  },
}

/** Disco / French House loudness, crest, and stereo audit targets. */
export const DISCO_REFERENCE_TARGET: ReferenceTarget = {
  id: 'disco',
  lufsMin: -17.5,
  lufsMax: -12.5,
  lufsSpreadMax: 3.5,
  peakMax: -0.5,
  crestMin: 3.5,
  crestMax: 9.0,
  widthMin: 18,
  subMonoCorrMin: 0.85,
  dynamicArcMin: 2.0,
  spectralTargets: {
    lowDb: [-10, 2],
    highDb: [-18, -3],
  },
}

/** Genre Pack v2 manifest for Sophisticated Disco / French House (`disco`). */
export const DISCO_MANIFEST: GenreManifest = {
  id: 'disco',
  name: 'French Disco',
  description:
    'Chic, Daft Punk, Parcels, and Todd Terje inspired disco and French house with syncopated guitar skanks, octave slap bass, and lush Rhodes.',
  meter: SYNTHWAVE_METER,
  roleGraph: SYNTHWAVE_ROLE_GRAPH,
  library: discoLibrary,
  sheets: [],
  defaultStyle: 'disco',
  forms: ['verse-chorus', 'progressive', 'driving-opener', 'pre-chorus-drop'],
  mixProfile: DISCO_MIX_PROFILE,
  cast: DISCO_CAST,
  referenceTarget: DISCO_REFERENCE_TARGET,
  productionDefaults: {
    effects: true,
    breathe: true,
    interlock: true,
    timbreDna: 1,
  },
  stations: [
    {
      id: 'french-disco',
      name: 'French Disco',
      description:
        'Chic, Daft Punk, Parcels, and Todd Terje inspired disco grooves.',
      defaultStyle: 'disco',
      rigIds: ['french-disco'],
    },
  ],
}
