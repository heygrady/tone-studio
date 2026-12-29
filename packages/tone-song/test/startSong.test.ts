import type { Clip, ClipNote, Part } from '@heygrady/tone-midi'
import { describe, expect, it } from 'vite-plus/test'
import {
  compose,
  countBars,
  findMoods,
  MOODS,
  type SongSheet,
  startSong,
} from '../src/index.js'
import { outrun, sampleSheet } from './fixtures/song.js'

const { loop: _, ...withoutLoop } = sampleSheet
const total = countBars(sampleSheet)

/** The same song a fourth higher and a little faster, to go on with. */
const second: SongSheet = {
  ...sampleSheet,
  name: 'second',
  key: 'D minor',
  tempo: sampleSheet.tempo + 4,
}

const phrase = (index: number) => ({ from: index * 4, to: index * 4 + 4 })

const notesOf = (clips: Clip[], part: Part): ClipNote[] =>
  clips.find((clip) => clip.part === part)?.notes ?? []

describe('a song that never ends', () => {
  it('plays the sheet as compose does, also after it has looped', () => {
    const song = startSong([sampleSheet], outrun, 'a')

    for (let index = 0; index < total; index++) {
      expect(song.compose(phrase(index))).toEqual(
        compose(sampleSheet, outrun, 'a', phrase(index))
      )
    }
  })

  it('has notes after ten hours', () => {
    const song = startSong([sampleSheet], outrun, 'a')

    expect(song.compose({ from: 20_000, to: 20_016 })).not.toEqual([])
  })

  it('starts a sheet without a loop again', () => {
    const song = startSong([withoutLoop], outrun, 'a')

    expect(song.findMoods(total)).toEqual(findMoods(withoutLoop, 0))
    expect(
      song.compose({ from: total, to: total + 16 }).length
    ).toBeGreaterThan(0)
  })

  it('is a new take in each round', () => {
    const song = startSong([withoutLoop], outrun, 'a')
    const rounds = Array.from({ length: 5 }, (__, round) =>
      JSON.stringify(
        song.compose({ from: round * total, to: (round + 1) * total })
      )
    )

    expect(new Set(rounds).size).toBe(rounds.length)
  })

  it('gives the same bars again, when somebody asks twice', () => {
    const song = startSong([sampleSheet, second], outrun, 'a')
    const [early, late] = [{ from: 30, to: 40 }, phrase(90)]
    const first = song.compose(early)
    song.compose(late)

    expect(song.compose(early)).toEqual(first)
    expect(
      startSong([sampleSheet, second], outrun, 'a').compose(early)
    ).toEqual(first)
  })

  it('can be worked out in a worker', () => {
    const [sheets, library] = structuredClone([[sampleSheet], outrun] as const)
    const clips = startSong(sheets, library, 'a').compose(phrase(3))

    expect(structuredClone(clips)).toEqual(
      startSong([sampleSheet], outrun, 'a').compose(phrase(3))
    )
  })

  it('says at the start what is missing', () => {
    const [section] = sampleSheet.sections
    if (!section) throw new Error('no section')
    const last = { ...section, layers: { arp: { patterns: ['nothing'] } } }
    const broken = {
      ...sampleSheet,
      sections: [...sampleSheet.sections, last],
    }

    expect(() => startSong([broken], outrun, 'a')).toThrow(
      'there is no pattern "nothing" for arp in the library'
    )
    expect(() => startSong([], outrun, 'a')).toThrow('at least one sheet')
  })
})

describe('several sheets', () => {
  const song = startSong([sampleSheet, second], outrun, 'a')

  it('are played one after the other, each in its key and tempo', () => {
    expect(song.findTempo(total - 1)).toBe(sampleSheet.tempo)
    expect(song.findTempo(total)).toBe(second.tempo)
    expect(song.findTempo(2 * total)).toBe(sampleSheet.tempo)

    const roots = (at: number) =>
      song
        .compose({ from: at, to: at + total })
        .filter(({ part }) => part === 'bass')
        .flatMap(({ notes }) => notes.map(({ note }) => note % 12))
    // B natural is in A minor and not in D minor, and Bb the other way round.
    expect(roots(0)).not.toContain(10)
    expect(roots(total)).not.toContain(11)
  })

  it('go on from their loop section once they were heard', () => {
    const start = sampleSheet.sections.findIndex(
      ({ name }) => name === sampleSheet.loop
    )
    const intro = countBars({
      ...sampleSheet,
      sections: sampleSheet.sections.slice(0, start),
    })

    expect(intro).toBeGreaterThan(0)
    expect(song.findMoods(2 * total)).toEqual(findMoods(sampleSheet, intro))
    expect(song.findMoods(2 * total + total - intro)).toEqual(
      findMoods(second, intro)
    )
  })

  it('lead over to each other in small steps', () => {
    const chords = song
      .compose({ from: total - 8, to: total + 16 })
      .find(({ part }) => part === 'chords')
    const strikes = [
      ...Map.groupBy(chords?.notes ?? [], ({ step }) => step).values(),
    ].map((notes) => notes.map(({ note }) => note).sort((a, b) => a - b))

    expect(strikes.length).toBeGreaterThan(2)
    for (const [index, notes] of strikes.entries()) {
      const next = strikes[index + 1]
      if (!next) break
      for (const [voice, note] of notes.entries()) {
        expect(Math.abs((next[voice] ?? note) - note)).toBeLessThanOrEqual(5)
      }
    }
  })
})

describe('moods from the game', () => {
  const start = () => startSong([sampleSheet], outrun, 'a')
  /** Bars in which all parts of the fixture play. */
  const full = sampleSheet.sections.findIndex(
    ({ layers }) => layers.arp && layers.drums && layers.chords
  )
  const from = countBars({
    ...sampleSheet,
    sections: sampleSheet.sections.slice(0, full),
  })
  const { phrase: length } = sampleSheet
  const bars = { from, to: from + length }

  it('take the place of what the sheet says', () => {
    const count = (density: number) =>
      notesOf(start().compose(bars, { density }), 'drums').length

    expect(count(1)).toBeGreaterThan(count(0))
  })

  it('count from the next phrase on', () => {
    const [plain, played] = [start(), start()]
    const [first, rest] = [
      { from, to: from + 1 },
      { from: from + 1, to: from + length },
    ]
    const next = { from: from + length, to: from + 2 * length }
    played.compose(first)

    // The phrase has begun, so it stays as it is.
    expect(played.compose(rest, { density: 0, energy: 1 })).toEqual(
      plain.compose(rest)
    )
    expect(played.compose(next, { density: 0, energy: 1 })).not.toEqual(
      plain.compose(next)
    )
  })

  it('leave the notes alone when they are those of the sheet', () => {
    const song = start()

    for (let index = 0; index < 8; index++) {
      const same = Object.fromEntries(
        MOODS.map((mood) => [mood, undefined])
      ) as Record<string, undefined>
      expect(song.compose(phrase(index), same as object)).toEqual(
        start().compose(phrase(index))
      )
    }
  })

  it('stay between 0 and 1, whatever the game sends', () => {
    expect(start().compose(bars, { density: 7, energy: -3 })).toEqual(
      start().compose(bars, { density: 1, energy: 0 })
    )
    expect(start().compose(bars, { density: Number.NaN })).toEqual(
      start().compose(bars)
    )
  })

  it('do not change what the sheet says about itself', () => {
    const song = start()
    song.compose(bars, { energy: 1, brightness: 1 })

    expect(song.findMoods(from)).toEqual(findMoods(sampleSheet, from))
  })
})

describe('dynamic transitions', () => {
  const third: SongSheet = {
    ...sampleSheet,
    name: 'third',
    key: 'E minor',
    tempo: sampleSheet.tempo + 16,
  }

  it('transitions to another sheet by name or object at the next phrase boundary', () => {
    const song = startSong([sampleSheet, second], outrun, 't1')

    // Compose the first 4 bars of an 8-bar phrase: phrase [0, 8) stays on sampleSheet.
    song.compose({ from: 0, to: 4 })
    const switchBar = song.transitionTo('second')
    expect(switchBar).toBe(8)
    expect(song.findSheet(0).name).toBe(sampleSheet.name)
    expect(song.findSheet(7).name).toBe(sampleSheet.name)
    expect(song.findSheet(8).name).toBe('second')

    // Compose the remainder of the outgoing phrase and into the new sheet.
    const rest = song.compose({ from: 4, to: 8 })
    expect(rest.length).toBeGreaterThan(0)
    expect(song.findMoods(8)).toEqual(findMoods(second, 0))

    // Transition by sheet object to a new sheet at the next phrase boundary (16).
    song.compose({ from: 8, to: 12 })
    const nextSwitch = song.transitionTo(third)
    expect(nextSwitch).toBe(16)
    expect(song.findSheet(15).name).toBe('second')
    expect(song.findSheet(16).name).toBe('third')
    expect(song.compose({ from: 12, to: 20 }).length).toBeGreaterThan(0)
  })

  it('glides tempo gradually over tempoBars and supports instant switches', () => {
    const song = startSong([sampleSheet, third], outrun, 'tempo')
    song.compose({ from: 0, to: 4 })
    const switchBar = song.transitionTo('third', { tempoBars: 8 })
    expect(switchBar).toBe(8)

    expect(song.findTempo(7)).toBe(sampleSheet.tempo)
    expect(song.findTempo(8)).toBeCloseTo(sampleSheet.tempo)
    expect(song.findTempo(12)).toBeCloseTo(
      (sampleSheet.tempo + third.tempo) / 2
    )
    expect(song.findTempo(16)).toBe(third.tempo)

    const instant = startSong([sampleSheet, third], outrun, 'tempo')
    instant.compose({ from: 0, to: 4 })
    instant.transitionTo('third', { tempoBars: 0 })
    expect(instant.findTempo(7)).toBe(sampleSheet.tempo)
    expect(instant.findTempo(8)).toBe(third.tempo)

    // Default tempoBars is tightened to 2 bars (no 8-bar post-cutover warp).
    const tight = startSong([sampleSheet, third], outrun, 'tempo-default')
    tight.compose({ from: 0, to: 4 })
    tight.transitionTo('third')
    expect(tight.findTempo(10)).toBe(third.tempo)

    // preGlide finishes gliding before switchBar so Track B enters dead-on native tempo.
    const pre = startSong([sampleSheet, third], outrun, 'tempo-preglide')
    pre.compose({ from: 0, to: 4 })
    pre.transitionTo('third', { tempoBars: 4, preGlide: true })
    expect(pre.findTempo(4)).toBeCloseTo(sampleSheet.tempo)
    expect(pre.findTempo(6)).toBeCloseTo((sampleSheet.tempo + third.tempo) / 2)
    expect(pre.findTempo(8)).toBe(third.tempo)
  })

  it('replaces uncomposed future transitions when steering rapidly', () => {
    const song = startSong([sampleSheet, second, third], outrun, 'rapid')
    song.compose({ from: 0, to: 4 })

    expect(song.transitionTo('second')).toBe(8)
    expect(song.transitionTo('third')).toBe(8)
    expect(song.findSheet(8).name).toBe('third')
  })

  it('replaces the upcoming playlist with setSheets', () => {
    const song = startSong([sampleSheet], outrun, 'list')
    song.compose({ from: 0, to: 4 })
    const switchBar = song.setSheets([second, third])
    expect(switchBar).toBe(8)

    expect(song.findSheet(8).name).toBe('second')
    expect(song.findSheet(8 + total).name).toBe('third')
  })

  it('leads chords smoothly across a mid-section transition', () => {
    const song = startSong([sampleSheet, second], outrun, 'voice')
    // Move into `drive` (16 bars: 8..24) and transition at bar 16 (mid-section).
    song.compose({ from: 0, to: 12 })
    expect(song.transitionTo('second')).toBe(16)

    const chords = song
      .compose({ from: 12, to: 20 })
      .find(({ part }) => part === 'chords')
    const strikes = [
      ...Map.groupBy(chords?.notes ?? [], ({ step }) => step).values(),
    ].map((notes) => notes.map(({ note }) => note).sort((a, b) => a - b))

    expect(strikes.length).toBeGreaterThan(2)
    for (const [index, notes] of strikes.entries()) {
      const next = strikes[index + 1]
      if (!next) break
      for (const [voice, note] of notes.entries()) {
        expect(Math.abs((next[voice] ?? note) - note)).toBeLessThanOrEqual(6)
      }
    }
  })

  it('is deterministic for the same seed and transition sequence', () => {
    const run = () => {
      const song = startSong([sampleSheet, second, third], outrun, 'det')
      const a = song.compose({ from: 0, to: 4 })
      song.transitionTo('second')
      const b = song.compose({ from: 4, to: 16 })
      song.transitionTo('third', { tempoBars: 4 })
      const c = song.compose({ from: 16, to: 28 })
      return [a, b, c]
    }
    expect(run()).toEqual(run())
  })

  it('validates transition targets up front', () => {
    const song = startSong([sampleSheet], outrun, 'err')
    expect(() => song.transitionTo('missing')).toThrow(
      'There is no sheet "missing" in this song'
    )
    expect(() => song.setSheets([])).toThrow('at least one sheet')
  })

  it('rounds explicit atBar up to a phrase boundary', () => {
    const song = startSong([sampleSheet, second], outrun, 'snap')
    expect(song.transitionTo('second', { atBar: 10 })).toBe(16)
    expect(song.findSheet(15).name).toBe(sampleSheet.name)
    expect(song.findSheet(16).name).toBe('second')
  })

  it('reports the active key and scale across sheets and transitions', () => {
    const song = startSong([sampleSheet, second], outrun, 'keys')
    expect(song.findKey(0)).toEqual({
      root: 'A',
      mode: 'minor',
      pitchClass: 9,
      scale: [0, 2, 3, 5, 7, 8, 10],
    })
    song.transitionTo('second', { atBar: 8 })
    expect(song.findKey(7).root).toBe('A')
    expect(song.findKey(8)).toEqual({
      root: 'D',
      mode: 'minor',
      pitchClass: 2,
      scale: [0, 2, 3, 5, 7, 8, 10],
    })
  })

  it('inserts a 1-bar V7 turnaround before cross-key transitions and leaves same-key untouched', () => {
    // A minor -> D minor: bar 7 (final bar before switchBar 8) must play A7 (A, C#, E, G).
    const cross = startSong([sampleSheet, second], outrun, 'bridge')
    cross.compose({ from: 0, to: 4 })
    expect(cross.transitionTo('second')).toBe(8)
    const crossChords = cross
      .compose({ from: 4, to: 8 })
      .find((c) => c.part === 'chords')
    const bar7Notes = (crossChords?.notes ?? []).filter(
      (n) => n.step >= 3 * 16 && n.step < 4 * 16
    )
    const bar7Classes = new Set(bar7Notes.map((n) => n.note % 12))
    expect(bar7Classes.has(9)).toBe(true) // A
    expect(bar7Classes.has(1)).toBe(true) // C# (leading tone into D minor)
    expect(bar7Classes.has(4)).toBe(true) // E
    expect(bar7Classes.has(7)).toBe(true) // G

    // A minor -> A minor (same key): bar 7 must match the non-transitioned chords verbatim.
    const sameKeyTarget = { ...second, name: 'same-key', key: sampleSheet.key }
    const plain = startSong([sampleSheet], outrun, 'bridge-same')
    const plainBar7 = plain
      .compose({ from: 0, to: 8 })
      .find((c) => c.part === 'chords')
      ?.notes.filter((n) => n.step >= 7 * 16 && n.step < 8 * 16)
      .map(({ note, step, length }) => ({ note, step: step - 7 * 16, length }))

    const same = startSong([sampleSheet, sameKeyTarget], outrun, 'bridge-same')
    same.compose({ from: 0, to: 4 })
    expect(same.transitionTo('same-key')).toBe(8)
    const sameBar7 = same
      .compose({ from: 4, to: 8 })
      .find((c) => c.part === 'chords')
      ?.notes.filter((n) => n.step >= 3 * 16 && n.step < 4 * 16)
      .map(({ note, step, length }) => ({ note, step: step - 3 * 16, length }))

    expect(sameBar7).toEqual(plainBar7)
  })

  it('reactively updates humanize, effects, breathe, and interlock via setOptions', () => {
    const song = startSong([sampleSheet], outrun, 'reactive', {
      effects: false,
      breathe: false,
      interlock: false,
    })
    const before = song.compose({ from: 0, to: 8 })
    expect(before.find((c) => c.part === 'effects')).toBeUndefined()

    song.setOptions({
      effects: true,
      breathe: true,
      interlock: true,
      humanize: { timing: 0.02, velocity: 4 },
    })

    // Compose up to the end of intro / section transition where effects emit.
    const after = song.compose({ from: 8, to: 28 })
    const effects = after.find((c) => c.part === 'effects')
    expect(effects?.notes.length).toBeGreaterThan(0)

    // Compare humanized notes against an unhumanized twin on the same window.
    const dry = startSong([sampleSheet], outrun, 'reactive', {
      effects: true,
      breathe: true,
      interlock: true,
    })
    dry.compose({ from: 0, to: 8 })
    const dryAfter = dry.compose({ from: 8, to: 28 })
    expect(after).not.toEqual(dryAfter)
  })

  it('inspects the active section, chord, patterns, and transition countdown with findPlan', () => {
    const song = startSong([sampleSheet, second], outrun, 'inspect')
    const intro = song.findPlan(0)
    expect(intro).toBeDefined()
    expect(intro?.bar).toBe(0)
    expect(intro?.sheet).toBe(sampleSheet.name)
    expect(intro?.section).toBe('intro')
    expect(intro?.barInSection).toBe(0)
    expect(intro?.sectionBars).toBe(8)
    expect(intro?.chord).toBeDefined()
    expect(Object.keys(intro?.patterns ?? {}).length).toBeGreaterThan(0)
    expect(intro?.transition).toBeUndefined()

    const switchBar = song.transitionTo('second', {
      atBar: 8,
      transitionStyle: 'bass-swap',
    })
    expect(switchBar).toBe(8)
    const pre = song.findPlan(6)
    expect(pre?.transition).toEqual({ barsToNext: 2, style: 'bass-swap' })
    const entry = song.findPlan(8)
    expect(entry?.sheet).toBe('second')
    expect(entry?.transition).toEqual({ isEntry: true, style: 'bass-swap' })
  })

  it('executes bass-swap, filter-wash, and ambient-bridge DJ transition styles', () => {
    const bassSwap = startSong([sampleSheet, second], outrun, 'dj-bs', {
      effects: true,
    })
    bassSwap.compose({ from: 0, to: 12 })
    expect(
      bassSwap.transitionTo('second', { transitionStyle: 'bass-swap' })
    ).toBe(16)
    const bsClips = bassSwap.compose({ from: 12, to: 22 })
    // Pre-switch bars 14 & 15 (steps 32..63 relative to from:12) drop bass and kick.
    const bsBassPre = (
      bsClips.find((c) => c.part === 'bass')?.notes ?? []
    ).filter((n) => n.step >= 2 * 16 && n.step < 4 * 16)
    const bsKickPre = (
      bsClips.find((c) => c.part === 'drums')?.notes ?? []
    ).filter((n) => n.step >= 2 * 16 && n.step < 4 * 16 && n.note === 36)
    const bsFx = bsClips.find((c) => c.part === 'effects')?.notes ?? []
    const bsBassIn = (
      bsClips.find((c) => c.part === 'bass')?.notes ?? []
    ).filter((n) => n.step >= 4 * 16)
    expect(bsBassPre).toEqual([])
    expect(bsKickPre).toEqual([])
    expect(bsFx.some((n) => n.note === 48 && n.step === 4 * 16)).toBe(true)
    expect(bsBassIn.length).toBeGreaterThan(0)

    const wash = startSong([sampleSheet, second], outrun, 'dj-fw', {
      effects: true,
    })
    wash.compose({ from: 0, to: 12 })
    expect(
      wash.transitionTo('second', { transitionStyle: 'filter-wash' })
    ).toBe(16)
    const washClips = wash.compose({ from: 12, to: 18 })
    const washLeadPre = (
      washClips.find((c) => c.part === 'lead')?.notes ?? []
    ).filter((n) => n.step >= 2 * 16 && n.step < 4 * 16)
    const washFx = washClips.find((c) => c.part === 'effects')?.notes ?? []
    expect(washLeadPre).toEqual([])
    // Reverse swell (MIDI 62) fires on bar 15 (step 3 * 16 relative to from:12).
    expect(washFx.some((n) => n.note === 62 && n.step === 3 * 16)).toBe(true)

    const bridge = startSong([sampleSheet, second], outrun, 'dj-ab', {
      effects: true,
    })
    bridge.compose({ from: 0, to: 12 })
    expect(
      bridge.transitionTo('second', { transitionStyle: 'ambient-bridge' })
    ).toBe(16)
    const bridgeClips = bridge.compose({ from: 12, to: 18 })
    const bridgeDrumsPre = (
      bridgeClips.find((c) => c.part === 'drums')?.notes ?? []
    ).filter((n) => n.step >= 2 * 16 && n.step < 4 * 16)
    const bridgeLeadPre = (
      bridgeClips.find((c) => c.part === 'lead')?.notes ?? []
    ).filter((n) => n.step >= 2 * 16 && n.step < 4 * 16)
    expect(bridgeDrumsPre).toEqual([])
    expect(bridgeLeadPre).toEqual([])
  })

  it('survives a 500-bar endless soak with 10 consecutive transitions cleanly', () => {
    const song = startSong([sampleSheet], outrun, 'soak-500', {
      effects: true,
      breathe: true,
      interlock: true,
    })
    let bar = 0
    let lastSwitchBar = 0
    for (let tx = 0; tx < 10; tx++) {
      const nextSheet = {
        ...sampleSheet,
        name: `soak-track-${tx + 1}`,
        tempo: 100 + ((tx * 3) % 16),
      }
      for (let chunk = 0; chunk < 12; chunk++) {
        const clips = song.compose({ from: bar, to: bar + 4 })
        expect(clips.length).toBeGreaterThan(0)
        const inspection = song.findPlan(bar)
        expect(inspection).toBeDefined()
        bar += 4
      }
      const switchBar = song.transitionTo(nextSheet, {
        tempoBars: 4,
        transitionStyle: tx % 2 === 0 ? 'riser-drop' : 'bass-swap',
      })
      expect(switchBar).toBeGreaterThanOrEqual(bar)
      lastSwitchBar = switchBar
      const bridge = song.compose({ from: bar, to: bar + 4 })
      expect(bridge.length).toBeGreaterThan(0)
      bar += 4
    }
    expect(bar).toBeGreaterThanOrEqual(500)
    expect(song.findSheet(lastSwitchBar).name).toBe('soak-track-10')
  })
})
