export {
  buildArrangement,
  type BuildArrangementOptions,
  deriveCueSheet,
} from './arrangement.js'
export { type AssembleOptions, assembleSong } from './assembleSong.js'
export { STYLE_BLUEPRINTS, type StyleBlueprint } from './blueprints.js'
export { compose, type ComposeOptions } from './compose/compose.js'
export { addBassApproachNote } from './compose/composeBars.js'
export { applyChordVoiceWeighting } from './compose/composeChords.js'
export { buildPreDropRoll } from './compose/composeDrums.js'
export { applyArpArticulation } from './compose/composeTune.js'
export {
  DJ_TRANSITION_STYLES,
  type DjTransitionStyle,
  EFFECT_NOTES,
  type TransitionEffectInfo,
} from './compose/effects.js'
export { countBars, findBar, type Spot } from './compose/findBar.js'
export { type HumanizeOptions } from './compose/humanize.js'
export { findMoods } from './compose/moods.js'
export {
  type BarInspection,
  type Song,
  type SongKey,
  startSong,
  type StartSongOptions,
  type TransitionOptions,
} from './compose/startSong.js'
export {
  coordinateArpWithLead,
  hocketArpAroundLead,
  interlockChordsUnderLead,
  KICK_BASS_BOOST,
  lockBassToKick,
  MELODY_CHORD_CLEARANCE,
} from './compose/interlock.js'
export {
  FORM_NAMES,
  type FormBlueprint,
  type FormName,
  FORMS,
  type FormSectionSpec,
  type HarmonyRole,
  pickFormForStyle,
} from './forms.js'
export { effectiveSectionKey, formatKey } from './harmony/key.js'
export { formatProblems, type Problem } from './format/Problem.js'
export { type Reading, readItems } from './format/readItems.js'
export { writeItem, writeItems } from './format/writeItem.js'
export { exportMidi, type ExportMidiOptions } from './exportMidi.js'
export {
  type ImportedMidiPattern,
  importMidiPattern,
  type ImportMidiOptions,
} from './importMidi.js'
export { makeLibrary } from './makeLibrary.js'
export {
  assembleSongWithMotifs,
  deriveArpEcho,
  deriveBassAnchor,
  generateMotif,
  type GenerateMotifOptions,
  LEAD_STRUCTURES,
  type LeadStructure,
  type Motif,
  type MotifNote,
  type MotifTransform,
  synthesizeLeadPattern,
  type SynthesizeLeadOptions,
  transformMotif,
} from './motif.js'
export {
  DISCO_CAST,
  DISCO_MANIFEST,
  DISCO_MIX_PROFILE,
  DISCO_REFERENCE_TARGET,
  discoLibrary,
  type DjStationSpec,
  type GenreManifest,
  type GenreMeterSpec,
  type GenreProductionDefaults,
  getGenreManifest,
  type InstrumentCast,
  listGenreManifests,
  type MasterProfile,
  type MixProfile,
  type ReferenceTarget,
  registerGenre,
  type RoleBehavior,
  type RoleGraph,
  type RoleSpec,
  SPACE_PROG_CAST,
  SPACE_PROG_MANIFEST,
  SPACE_PROG_MIX_PROFILE,
  SPACE_PROG_REFERENCE_TARGET,
  SPACE_PROG_ROLE_GRAPH,
  spaceProgLibrary,
  type SpatialRule,
  SYNTHWAVE_CAST,
  SYNTHWAVE_MANIFEST,
  SYNTHWAVE_METER,
  SYNTHWAVE_MIX_PROFILE,
  SYNTHWAVE_REFERENCE_TARGET,
  SYNTHWAVE_ROLE_GRAPH,
} from './genre/index.js'
export { type GenrePack } from './pack.js'
export {
  ambientPack,
  darksynthPack,
  discoPack,
  dreamwavePack,
  gridPack,
  nightdrivePack,
  outrunPack,
  PACK_NAMES,
  type PackName,
  PACKS,
  spaceProgPack,
  starlightPack,
} from './packs.js'
export {
  type ReinterpretOptions,
  reinterpretSheet,
  STYLE_NAMES,
  type StyleMoodShift,
  type StyleName,
  type StyleProfile,
  STYLES,
} from './reinterpretSheet.js'
export { STYLE_DESCRIPTORS, type StyleDescriptor } from './styleDescriptors.js'
export { type PitchedPart, RANGES } from './ranges.js'
export {
  type ArrangementCueSheet,
  type BarRange,
  type ChordBars,
  isClosingRole,
  isGrooveRole,
  isOpeningRole,
  isPeakRole,
  isTensionRole,
  type Item,
  type Layer,
  type Library,
  type Mood,
  MOODS,
  type Moods,
  type Pattern,
  PATTERN_PARTS,
  type PatternBar,
  type PatternPart,
  type Progression,
  PROGRESSION_ROLES,
  type ProgressionRole,
  type Ramp,
  type Section,
  SECTION_MOMENTS,
  type SectionMoment,
  SECTION_ROLES,
  type SectionRole,
  type SectionRoleCategory,
  sectionRoleCategory,
  type SectionMoods,
  type Seed,
  type SongSheet,
} from './types.js'
export { readBack } from './show/readBack.js'
export { showBars } from './show/showBars.js'
export { showSheet } from './show/showSheet.js'
