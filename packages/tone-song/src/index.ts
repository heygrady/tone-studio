export { type AssembleOptions, assembleSong } from './assembleSong.js'
export { compose, type ComposeOptions } from './compose/compose.js'
export { EFFECT_NOTES } from './compose/effects.js'
export { countBars, findBar, type Spot } from './compose/findBar.js'
export { type HumanizeOptions } from './compose/humanize.js'
export { findMoods } from './compose/moods.js'
export {
  type Song,
  type SongKey,
  startSong,
  type StartSongOptions,
  type TransitionOptions,
} from './compose/startSong.js'
export { formatProblems, type Problem } from './format/Problem.js'
export { type Reading, readItems } from './format/readItems.js'
export { writeItem, writeItems } from './format/writeItem.js'
export { makeLibrary } from './makeLibrary.js'
export {
  assembleSongWithMotifs,
  generateMotif,
  type Motif,
  type MotifNote,
  type MotifTransform,
  synthesizeLeadPattern,
  transformMotif,
} from './motif.js'
export { type GenrePack } from './pack.js'
export {
  type ReinterpretOptions,
  reinterpretSheet,
  STYLE_NAMES,
  type StyleMoodShift,
  type StyleName,
  type StyleProfile,
  STYLES,
} from './reinterpretSheet.js'
export { type PitchedPart, RANGES } from './ranges.js'
export {
  type BarRange,
  type ChordBars,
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
  type Ramp,
  type Section,
  type SectionMoods,
  type Seed,
  type SongSheet,
} from './types.js'
export { readBack } from './show/readBack.js'
export { showBars } from './show/showBars.js'
export { showSheet } from './show/showSheet.js'
