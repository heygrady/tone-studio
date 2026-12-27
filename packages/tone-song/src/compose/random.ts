import { Rng } from '@heygrady/tone-math'

/**
 * A number from 0 to 1 that depends only on what it is for. There is no sequence
 * that has to be played from the start, so any bar can be written without the ones
 * before it, and a change in one part changes nothing in the others.
 */
export type Dice = (...what: (string | number)[]) => number

export function makeDice(...where: (string | number)[]): Dice {
  const prefix = where.join('/')
  return (...what) => new Rng(`${prefix}/${what.join('/')}`).next()
}
