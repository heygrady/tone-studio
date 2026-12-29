import { FORM_NAMES } from '../forms.js'
import { outrunPack } from '../packs.js'
import { RANGES } from '../ranges.js'
import type {
  GenreManifest,
  GenreMeterSpec,
  InstrumentCast,
  MixProfile,
  ReferenceTarget,
  RoleGraph,
} from './types.js'

/** Standard 4/4, 16-steps-per-bar synthwave grid. */
export const SYNTHWAVE_METER: GenreMeterSpec = {
  numerator: 4,
  denominator: 4,
  stepsPerBar: 16,
  beatsPerBar: 4,
  accentSteps: [0, 8],
  swingSubdivision: '16n',
}

/** Classic 6-part synthwave role graph matching existing `PARTS` & `RANGES`. */
export const SYNTHWAVE_ROLE_GRAPH: RoleGraph = {
  drums: {
    id: 'drums',
    behavior: 'percussion',
    range: [35, 81],
    polyphonic: true,
    monoLowEnd: true,
  },
  bass: {
    id: 'bass',
    behavior: 'bass',
    range: [RANGES.bass.low, RANGES.bass.high],
    firstRoot: 40,
    polyphonic: false,
    monoLowEnd: true,
    drySends: true,
    duckBy: 'drums',
    interlock: { lockTo: 'drums:kick' },
  },
  chords: {
    id: 'chords',
    behavior: 'harmonic',
    range: [RANGES.chords.low, RANGES.chords.high],
    firstRoot: 57,
    polyphonic: true,
    duckBy: 'drums',
    interlock: { yieldTo: ['lead'], clearanceSemitones: 3 },
  },
  arp: {
    id: 'arp',
    behavior: 'ostinato',
    range: [RANGES.arp.low, RANGES.arp.high],
    firstRoot: 60,
    polyphonic: false,
    duckBy: 'drums',
    interlock: { yieldTo: ['lead'], clearanceSemitones: 5 },
  },
  lead: {
    id: 'lead',
    behavior: 'melodic',
    range: [RANGES.lead.low, RANGES.lead.high],
    firstRoot: 69,
    polyphonic: false,
  },
  effects: {
    id: 'effects',
    behavior: 'fx',
    range: [36, 72],
    polyphonic: true,
  },
}

/** Canonical synthwave master bus, spatial staging, and energy curve profile. */
export const SYNTHWAVE_MIX_PROFILE: MixProfile = {
  id: 'synthwave',
  master: {
    ceilingDb: -1,
    tapeDrive: 0.22,
    warmthLowpassHz: 14_500,
    compressor: {
      thresholdDb: -14,
      ratio: 2.5,
      attackSec: 0.02,
      releaseSec: 0.18,
    },
    reverbHighpassHz: 250,
  },
  spatial: {
    drums: { panRange: [0, 0] },
    bass: { panRange: [0, 0] },
    chords: { panRange: [-0.08, 0.08] },
    lead: { panRange: [-0.28, 0.28] },
    arp: { panRange: [-0.64, 0.64], counterPanTo: 'lead' },
    effects: { panRange: [-0.35, 0.35] },
  },
  energyCurves: {
    drums: [-2.5, 0, 1.5],
    bass: [-2, 0, 1.2],
    chords: [-1.5, 0, 0.8],
    arp: [-3, 0, 1.5],
    lead: [-2, 0, 1.8],
    effects: [-4, 0, 1],
  },
  allowBuildHpfSweep: true,
  allowTransitionFx: true,
  defaultDuckerDepthDb: 3.5,
  roomArchetypes: ['tight-studio', 'neon-plate', 'big-80s-hall'],
}

/** Default synthwave instrument cast pools. */
export const SYNTHWAVE_CAST: InstrumentCast = {
  id: 'synthwave',
  pools: {
    drums: ['gated-80s', 'linndrum', 'tr-808', 'tr-909', 'simmons-hex'],
    bass: ['moog-sub', 'sh101-bass', 'fm-bass', 'tb303-acid', 'slap-bass'],
    chords: [
      'juno-poly',
      'prophet-brass',
      'dx7-ep',
      'solina-strings',
      'ob-pad',
    ],
    arp: ['juno-arp', 'sh101-arp', 'fm-marimba', 'prophet-pluck', 'pwm-arp'],
    lead: ['cs80-sweep', 'prophet-lead', 'mono-lead', 'fm-lead', 'pwm-flute'],
    effects: ['riser-fx'],
  },
  defaults: {
    drums: 'gated-80s',
    bass: 'moog-sub',
    chords: 'juno-poly',
    arp: 'juno-arp',
    lead: 'cs80-sweep',
    effects: 'riser-fx',
  },
}

/** Canonical synthwave loudness, crest, and stereo audit targets. */
export const SYNTHWAVE_REFERENCE_TARGET: ReferenceTarget = {
  id: 'synthwave',
  lufsMin: -18.5,
  lufsMax: -13.5,
  lufsSpreadMax: 3.5,
  peakMax: -0.5,
  crestMin: 2.0,
  crestMax: 7.5,
  widthMin: 15,
  subMonoCorrMin: 0.85,
  dynamicArcMin: 2.0,
  spectralTargets: {
    lowDb: [-11, 2],
    highDb: [-20, -4],
  },
}

/** Canonical Genre Pack v2 manifest wrapping the existing synthwave catalog with zero regression. */
export const SYNTHWAVE_MANIFEST: GenreManifest = {
  id: 'synthwave',
  name: 'Synthwave / Outrun',
  description:
    'Warm analog 80s synthwave, nightdrive, grid, dreamwave, darksynth, starlight, and deep-space ambient catalog.',
  meter: SYNTHWAVE_METER,
  roleGraph: SYNTHWAVE_ROLE_GRAPH,
  library: outrunPack.library,
  sheets: outrunPack.sheets,
  defaultStyle: outrunPack.defaultStyle,
  forms: FORM_NAMES,
  mixProfile: SYNTHWAVE_MIX_PROFILE,
  cast: SYNTHWAVE_CAST,
  referenceTarget: SYNTHWAVE_REFERENCE_TARGET,
  productionDefaults: {
    effects: true,
    breathe: true,
    interlock: true,
    timbreDna: 1,
  },
}
