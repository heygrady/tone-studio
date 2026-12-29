import { STEPS_PER_BAR } from '@heygrady/tone-midi'
import {
  compose,
  type ComposeOptions,
  countBars,
  findMoods,
  type Library,
  type Seed,
  type SongSheet,
  startSong,
} from '@heygrady/tone-song'
import { cueMoods, type MusicCue } from './director.js'
import { type MixEngineer, resolveBarMixState } from './mixEngineer.js'
import {
  grooveForStyle,
  type ProductionMode,
  resolveProduction,
} from './production.js'
import type { Rig, Session } from './session.js'
import { mutateRig } from './timbreDna.js'

export interface SongOptions {
  /** Which take. Default: the one of the sheet */
  seed?: Seed | undefined
  /** How many bars from the start. Default: all, each section once */
  bars?: number | undefined
  /**
   * Production pipeline preset or overrides. Defaults to `'studio'` so offline
   * renders match live `<Soundtrack>` playback. Pass `'raw'` for untouched clips.
   */
  production?: ProductionMode | undefined
  /** Optional semantic music cue merged into the session moods (live/offline parity). */
  cue?: MusicCue | undefined
  /** Optional pluggable mix engineer applied to the effective rig (live/offline parity). */
  mixEngineer?: MixEngineer | undefined
}

/** Has a song composed, and puts it on the desk with a rig. */
export function songSession(
  sheet: SongSheet,
  library: Library,
  rig: Rig,
  {
    seed = sheet.seed,
    bars = countBars(sheet),
    production = 'studio',
    cue,
    mixEngineer,
  }: SongOptions = {}
): Session {
  const prod = resolveProduction(production)
  const resolvedHumanize =
    production === undefined || production === 'studio'
      ? grooveForStyle(sheet.style)
      : prod.humanize
  const composeOptions: ComposeOptions | undefined =
    resolvedHumanize !== undefined ||
    prod.effects ||
    prod.breathe ||
    prod.interlock
      ? {
          ...(resolvedHumanize !== undefined && { humanize: resolvedHumanize }),
          ...(prod.effects && { effects: true }),
          ...(prod.breathe && { breathe: true }),
          ...(prod.interlock && { interlock: true }),
        }
      : undefined

  const baseRig =
    prod.timbreDna > 0
      ? mutateRig(rig, `${sheet.name}:${seed}`, prod.timbreDna)
      : rig

  const cueOverride = cue === undefined ? undefined : cueMoods(cue)
  const moods = Array.from({ length: bars + 1 }, (_, bar) =>
    findMoods(sheet, bar)
  ).flatMap((sheetMoods) => {
    if (sheetMoods === undefined) return []
    return [
      {
        energy: cueOverride?.energy ?? sheetMoods.energy,
        brightness: cueOverride?.brightness ?? sheetMoods.brightness,
        space: cueOverride?.space ?? sheetMoods.space,
      },
    ]
  })

  const sampleBar = Math.min(
    Math.floor(bars / 2),
    Math.max(0, moods.length - 1)
  )
  const sampleMoods = moods[sampleBar] ?? moods[0]
  const song =
    mixEngineer !== undefined && sampleMoods !== undefined
      ? startSong([sheet], library, seed, composeOptions)
      : undefined
  const effectiveRig =
    mixEngineer !== undefined && sampleMoods !== undefined && song !== undefined
      ? resolveBarMixState(baseRig, {
          moods: sampleMoods,
          step: sampleBar * STEPS_PER_BAR,
          plan: song.findPlan(sampleBar),
          tonicRoot: song.findKey(sampleBar).root,
          mixEngineer,
        }).rig
      : baseRig

  return {
    tempo: sheet.tempo,
    clips: compose(sheet, library, seed, { from: 0, to: bars }, composeOptions),
    rig: effectiveRig,
    moods,
  }
}
