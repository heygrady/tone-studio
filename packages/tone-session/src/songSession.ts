import {
  compose,
  type ComposeOptions,
  countBars,
  findMoods,
  type Library,
  type Seed,
  type SongSheet,
} from '@heygrady/tone-song'
import { type ProductionMode, resolveProduction } from './production.js'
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
  }: SongOptions = {}
): Session {
  const prod = resolveProduction(production)
  const composeOptions: ComposeOptions | undefined =
    prod.humanize !== undefined ||
    prod.effects ||
    prod.breathe ||
    prod.interlock
      ? {
          ...(prod.humanize !== undefined && { humanize: prod.humanize }),
          ...(prod.effects && { effects: true }),
          ...(prod.breathe && { breathe: true }),
          ...(prod.interlock && { interlock: true }),
        }
      : undefined

  const effectiveRig =
    prod.timbreDna > 0
      ? mutateRig(rig, `${sheet.name}:${seed}`, prod.timbreDna)
      : rig

  return {
    tempo: sheet.tempo,
    clips: compose(sheet, library, seed, { from: 0, to: bars }, composeOptions),
    rig: effectiveRig,
    moods: Array.from({ length: bars + 1 }, (_, bar) =>
      findMoods(sheet, bar)
    ).flatMap((moods) => {
      if (moods === undefined) return []
      const { energy, brightness, space } = moods
      return [{ energy, brightness, space }]
    }),
  }
}
