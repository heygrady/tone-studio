/**
 * Every sound that can be played by name, and whether any may be heard.
 *
 * This file must not import Tone.js: event code loads it with the page, long
 * before audio is allowed to start.
 */

export interface PlayOptions {
  /** Seconds on the audio clock, to play at an exact later moment. Default now. */
  time?: number
  /** Replaces the sound's own note: a name such as `'C2'`, or a number in Hz. */
  note?: string | number
  /** Loudness from 0 to 1. Default 1. */
  velocity?: number
}

/** What a mounted sound can do. */
export interface SoundPlayer {
  play: (options: PlayOptions) => void
  start: () => void
  stop: () => void
}

const players = new Map<string, SoundPlayer>()
const held = new Set<string>()
const reported = new Set<string>()
let audible = false

/** Warn once per sound. A game loop would otherwise fill the console. */
function report(id: string, problem: unknown): void {
  if (reported.has(id)) return
  reported.add(id)
  console.warn(`Sound "${id}" did not play:`, problem)
}

/** Events must never fail because of audio. */
function attempt(id: string, action: (player: SoundPlayer) => void): void {
  const player = players.get(id)
  if (player === undefined) {
    report(id, 'no sound with this id is mounted')
    return
  }
  try {
    action(player)
  } catch (error) {
    report(id, error)
  }
}

/**
 * Play a sound once.
 *
 * Safe to call at any time and at any rate. While audio is loading, muted,
 * blocked or in a hidden tab the call does nothing, because a sound that comes
 * late is worse than none.
 */
export function play(id: string, options: PlayOptions = {}): void {
  if (audible) attempt(id, (player) => player.play(options))
}

/**
 * Keep a sound going until `release`.
 *
 * Calling it again changes nothing, so a game loop can call it on every frame.
 * If audio cannot be heard yet, the sound starts as soon as it can.
 */
export function hold(id: string): void {
  if (held.has(id)) return
  held.add(id)
  if (audible) attempt(id, (player) => player.start())
}

/** Let a held sound fade out. Does nothing if it is not held. */
export function release(id: string): void {
  if (held.delete(id) && audible) attempt(id, (player) => player.stop())
}

/** Say whether sounds can be heard. Held sounds pause and resume with it. */
export function setAudible(next: boolean): void {
  if (next === audible) return
  audible = next
  for (const id of held) {
    // A held sound may not be mounted yet. It starts when it is.
    if (players.has(id)) {
      attempt(id, (player) => (next ? player.start() : player.stop()))
    }
  }
}

/** Make a sound playable by name. Returns the function that removes it. */
export function registerPlayer(id: string, player: SoundPlayer): () => void {
  if (players.has(id)) {
    console.warn(`Two sounds have the id "${id}". Only the last one plays.`)
  }
  players.set(id, player)
  if (audible && held.has(id)) attempt(id, () => player.start())

  return () => {
    if (players.get(id) === player) players.delete(id)
  }
}
