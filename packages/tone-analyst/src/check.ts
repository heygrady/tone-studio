import { type Session, readSession, record } from '@heygrady/tone-session'
import { findErrors, findObservations, type Listening } from './faults.js'
import { measure, peakOf, rounded } from './measure.js'
import { drawBeforeAfter, drawScore, drawSpectrum } from './pictures.js'
import { type Numbers, writeRefusal, writeReport } from './report.js'
import { toWav } from './wav.js'

/** Files by their name. */
export type Files = Map<string, Uint8Array | string>

/** What a version leaves for the next one, so that they can be compared. */
export interface Version {
  numbers: Numbers
  score: Buffer
  spectrum: Buffer
}

/** Is told the new mix, because the same version again is not a new one. */
export type FindBefore = (
  mix: Uint8Array
) => Promise<Version | undefined> | Version | undefined

export interface Check {
  errors: string[]
  observations: string[]
  numbers: Numbers
  /** What `studio check` writes. The report is `report.md` */
  files: Files
}

/** Plays a session, and measures it. */
export async function listen(session: Session): Promise<Listening> {
  const tape = await record(session)
  const measured = (sound: typeof tape.mix) => measure(sound, tape.sampleRate)
  return {
    session,
    tape,
    mix: measured(tape.mix),
    pushed: rounded(peakOf(tape.pushed)),
    parts: Object.fromEntries(
      Object.entries(tape.parts).map(([part, sound]) => [part, measured(sound)])
    ),
  }
}

/**
 * The analyst: records a session, and says what is broken, what stands out and
 * how it sounds. The same session always gives the same files.
 *
 * @param name - The title of the report
 * @param data - What is in the file. It may be wrong
 * @param findBefore - Gives the version to compare with, if there is one
 */
export async function check(
  name: string,
  data: unknown,
  findBefore?: FindBefore
): Promise<Check> {
  const { session, errors: unreadable } = readSession(data)
  if (!session) {
    const files: Files = new Map([
      ['report.md', writeRefusal(name, unreadable)],
    ])
    return { errors: unreadable, observations: [], numbers: {}, files }
  }

  const piece = await listen(session)
  const { tape, mix, parts } = piece
  const errors = findErrors(piece)
  const observations = findObservations(piece)
  const numbers: Numbers = { mix, ...parts }
  const [score, spectrum] = [drawScore(piece), drawSpectrum(piece)]
  const mixFile = toWav(tape.mix, tape.sampleRate)
  const before = await findBefore?.(mixFile)
  const files: Files = new Map<string, Uint8Array | string>([
    [
      'report.md',
      writeReport({
        name,
        errors,
        observations,
        session,
        numbers,
        before: before?.numbers,
      }),
    ],
    ['numbers.json', `${JSON.stringify(numbers, null, 2)}\n`],
    ['score.png', score],
    ['spectrum.png', spectrum],
    ['mix.wav', mixFile],
    ...Object.entries(tape.parts).map(
      ([part, sound]) => [`${part}.wav`, toWav(sound, tape.sampleRate)] as const
    ),
  ])
  if (before) {
    files.set(
      'before-after.png',
      await drawBeforeAfter([before.score, before.spectrum], [score, spectrum])
    )
  }
  return { errors, observations, numbers, files }
}
