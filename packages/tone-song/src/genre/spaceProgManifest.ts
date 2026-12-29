import { spaceProgLibrary } from './spaceProgLibrary.js'
import { SYNTHWAVE_METER, SYNTHWAVE_ROLE_GRAPH } from './synthwaveManifest.js'
import type {
  GenreManifest,
  InstrumentCast,
  MixProfile,
  ReferenceTarget,
  RoleGraph,
} from './types.js'

/** Space-Prog role graph: bass is NOT ducked by kick and welcomes subtle warm hall ambience. */
export const SPACE_PROG_ROLE_GRAPH: RoleGraph = {
  ...SYNTHWAVE_ROLE_GRAPH,
  bass: {
    id: 'bass',
    behavior: 'bass',
    range: [28, 55],
    firstRoot: 40,
    polyphonic: false,
    monoLowEnd: true,
    drySends: false,
  },
}

/** 80s Pink Floyd / Space-Prog mix & master profile (wide open top-end, gentle dynamic bus, no forced HPF sweeps). */
export const SPACE_PROG_MIX_PROFILE: MixProfile = {
  id: 'space-prog',
  master: {
    ceilingDb: -1,
    tapeDrive: 0.06,
    warmthLowpassHz: null,
    compressor: {
      thresholdDb: -18,
      ratio: 1.8,
      attackSec: 0.03,
      releaseSec: 0.24,
    },
    reverbHighpassHz: 140,
  },
  spatial: {
    drums: { panRange: [0, 0] },
    bass: { panRange: [0, 0] },
    chords: { panRange: [-0.2, 0.2] },
    arp: { panRange: [-0.45, 0.45] },
    lead: { panRange: [-0.15, 0.15] },
    effects: { panRange: [-0.4, 0.4] },
  },
  energyCurves: {
    drums: [-3.5, 0, 1.8],
    bass: [-2.5, 0, 1.2],
    chords: [-2.5, 0, 1.0],
    arp: [-3.0, 0, 1.4],
    lead: [-2.5, 0, 2.0],
    effects: [-4, 0, 1],
  },
  allowBuildHpfSweep: false,
  allowTransitionFx: false,
  defaultDuckerDepthDb: 0,
  roomArchetypes: ['big-80s-hall', 'neon-plate'],
}

/** Pure-synth 80s Pink Floyd / Space-Prog instrument cast targeting Wave A cores & stompbox pedals. */
export const SPACE_PROG_CAST: InstrumentCast = {
  id: 'space-prog',
  pools: {
    drums: ['cinema-drums'],
    bass: ['moog-bass', 'sub-drone'],
    chords: ['hammond-b3', 'farfisa-prog', 'hybrid-strings'],
    arp: ['pink-arp-guitar', 'nylon-pluck'],
    lead: ['gilmour-lead', 'cs80-sweep'],
    effects: ['riser-fx'],
  },
  defaults: {
    drums: 'cinema-drums',
    bass: 'moog-bass',
    chords: 'hammond-b3',
    arp: 'pink-arp-guitar',
    lead: 'gilmour-lead',
    effects: 'riser-fx',
  },
}

/** Space-Prog loudness, wide dynamic crest, and stereo audit targets. */
export const SPACE_PROG_REFERENCE_TARGET: ReferenceTarget = {
  id: 'space-prog',
  lufsMin: -20.5,
  lufsMax: -14.5,
  lufsSpreadMax: 4.5,
  peakMax: -0.5,
  crestMin: 6.0,
  crestMax: 15.0,
  widthMin: 18,
  subMonoCorrMin: 0.8,
  dynamicArcMin: 3.0,
  spectralTargets: {
    lowDb: [-12, 2],
    highDb: [-20, -4],
  },
}

/** Genre Pack v2 manifest for 80s Pink Floyd / Space-Prog Synth-Rock (`space-prog`). */
export const SPACE_PROG_MANIFEST: GenreManifest = {
  id: 'space-prog',
  name: 'Space Prog',
  description:
    'Atmospheric 80s Pink Floyd / space-prog synth-rock with Leslie Hammond organs, echoing clean arpeggio guitars, and soaring Gilmour leads.',
  meter: SYNTHWAVE_METER,
  roleGraph: SPACE_PROG_ROLE_GRAPH,
  library: spaceProgLibrary,
  sheets: [],
  defaultStyle: 'space-prog',
  forms: ['cinematic-build', 'ambient-drift', 'progressive', 'halftime-bridge'],
  mixProfile: SPACE_PROG_MIX_PROFILE,
  cast: SPACE_PROG_CAST,
  referenceTarget: SPACE_PROG_REFERENCE_TARGET,
  productionDefaults: {
    effects: true,
    breathe: true,
    interlock: true,
    timbreDna: 1,
  },
  stations: [
    {
      id: 'space-prog',
      name: 'Space Prog',
      description: 'Atmospheric 80s Pink Floyd / space-prog journeys.',
      defaultStyle: 'space-prog',
      rigIds: ['space-prog'],
    },
  ],
}
