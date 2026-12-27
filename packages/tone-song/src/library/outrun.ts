import { formatProblems } from '../format/Problem.js'
import { readItems } from '../format/readItems.js'
import { makeLibrary } from '../makeLibrary.js'
import type { Item, Library, SongSheet } from '../types.js'

/**
 * A small library to have something to play. It is not finished music: better
 * patterns will replace it. It is written in the format of `docs/format.md`.
 */
export const OUTRUN_TEXT = `
progression: night-1
mode: minor
note: The minor chord first, then three major ones that never quite arrive.
harmony: i | VI | III | VII

progression: dawn-1
mode: major
note: Open and hopeful. The minor chord comes late.
harmony: I | V | vi | IV

pattern: drive-1
part: drums
note: The plain groove. Four on the floor, hats between the beats.

bar 1   1e+a 2e+a 3e+a 4e+a
kick    X... X... X... X...
snare   .... X... .... X...
hat     ..x. ..x. ..x. ..x.

pattern: drive-2
part: drums
note: The big groove. Sixteenth hats, and an open hat that pulls into the next bar.

bar 1   1e+a 2e+a 3e+a 4e+a
kick    X... X... X... X...
snare   .... X... .... X..o
hat     x.xo x.xo x.xo x...
open    .... .... .... ..x-

pattern: half-1
part: drums
note: Half as fast. The snare is only on beat 3.

bar 1   1e+a 2e+a 3e+a 4e+a
kick    X... .... ..x. ....
snare   .... .... X... ....
hat     x... x... x... x.o.

bar 2   1e+a 2e+a 3e+a 4e+a
kick    X... ...x ..x. ....
snare   .... .... X... ....
hat     x... x... x... x.oo

pattern: toms-1
part: fill
lands: crash
note: Down the toms on the last beat.

bar 1   1e+a 2e+a 3e+a 4e+a
kick    .... .... .... x...
tomhi   .... .... .... xx..
tomlo   .... .... .... ..xX

pattern: snares-1
part: fill
lands: crash
note: A snare roll that grows over two beats.

bar 1   1e+a 2e+a 3e+a 4e+a
kick    .... .... x... x...
snare   .... .... o.o. xxXX

pattern: gap-1
part: fill
note: Everything stops for a beat, and three hits lead back in.

bar 1   1e+a 2e+a 3e+a 4e+a
kick    .... .... X... ....
snare   .... .... X... .xXX

pattern: roll-1
part: bass
in: chord
note: Rolling sixteenths without the second one, so that the kick has room.

bar 1   1e+a 2e+a 3e+a 4e+a
notes   1.11 1.11 1.11 1.11
loud    X..o X..o X..o X..o

pattern: octaves-1
part: bass
in: chord
note: Eighths that jump between the root and the octave.

bar 1   1e+a 2e+a 3e+a 4e+a
notes   1.8. 1.8. 1.8. 1.8.

pattern: glide-1
part: bass
in: chord
note: Long roots, and a slide from the fifth into the octave.

bar 1   1e+a 2e+a 3e+a 4e+a
notes   1--- --1. 1--- 1.1.

bar 2   1e+a 2e+a 3e+a 4e+a
notes   1--- --1. 5--~ 8--~

pattern: hold-1
part: chords
note: One long chord in each bar.

bar 1   1e+a 2e+a 3e+a 4e+a
chord   x--- ---- ---- ----

pattern: pulse-1
part: chords
note: Short chords between the beats.

bar 1   1e+a 2e+a 3e+a 4e+a
chord   ..x. ..x. ..x. ..x.

pattern: push-1
part: chords
note: Pushes ahead of beat 3, and leaves the second bar more open.

bar 1   1e+a 2e+a 3e+a 4e+a
chord   X--- ..X- ---- x.x.

bar 2   1e+a 2e+a 3e+a 4e+a
chord   X--- ..X- ---- ----

pattern: rise-1
part: arp
in: chord
note: Straight up in sixteenths, an octave in every beat.

bar 1   1e+a 2e+a 3e+a 4e+a
notes   1358 1358 1358 1358
loud    X... .... X... ....

pattern: wave-1
part: arp
in: chord
note: Up and down over two octaves, in eighths.

bar 1   1e+a 2e+a 3e+a 4e+a
notes   1.5. 8.3. 5.3. 8.5.
octave  .... ..^. ^.^. ....

pattern: spark-1
part: arp
in: key
note: The same few notes over every chord, in groups of three.

bar 1   1e+a 2e+a 3e+a 4e+a
notes   5.85 .85. 85.8 5.8.
octave  .... .... .... ..^.

pattern: call-1
part: lead
in: chord
note: A question in the first bar, and room for an answer in the second.

bar 1   1e+a 2e+a 3e+a 4e+a
notes   5--- --3- 5--- 8---

bar 2   1e+a 2e+a 3e+a 4e+a
notes   ---- ---- ..5. 3.2.

pattern: hook-1
part: lead
in: key
note: Four bars that start alike and end differently. Bar 4 is almost empty.

bar 1   1e+a 2e+a 3e+a 4e+a
notes   3--. 4.5- ---- ..7.

bar 2   1e+a 2e+a 3e+a 4e+a
notes   5--- ---- 4-3- ....

bar 3   1e+a 2e+a 3e+a 4e+a
notes   3--. 4.5- ---- ..8.

bar 4   1e+a 2e+a 3e+a 4e+a
notes   7--- ---- ---- ....

pattern: long-1
part: lead
in: chord
note: One long note in each bar, for the big sections.

bar 1   1e+a 2e+a 3e+a 4e+a
notes   5--- ---- ---- --3.

bar 2   1e+a 2e+a 3e+a 4e+a
notes   3--- ---- ---- ----
`

/** A song of 64 bars that uses the library. */
export const SAMPLE_TEXT = `
sheet: sample-1
style: outrun
key: A minor
tempo: 104
seed: 1984
phrase: 8
note: Two builds, with a rest between them.

section: intro
bars: 8
harmony: night-1
fill: toms-1
chords: hold-1
arp: wave-1
moods: energy 0.3, density 0.5, tension 0.2, brightness 0.3, space 0.8, variation 0.1

section: drive
bars: 16
harmony: night-1
drums: drive-1
fill: toms-1
bass: roll-1
chords: hold-1
arp: rise-1
moods: energy 0.6, density 0.8, tension 0.3, brightness 0.5, space 0.5, variation 0.3

section: lift
bars: 8
harmony: i | i | VI | VII
drums: drive-2
fill: snares-1
bass: octaves-1
chords: pulse-1
lead: hook-1
moods: energy 0.8, density 1, tension 0.6, brightness 0.8, space 0.4, variation 0.4

section: rest
bars: 8
harmony: VI | VII | i | i
drums: half-1
fill: gap-1
bass: glide-1
chords: hold-1
arp: spark-1
moods: energy 0.3, density 0.6, tension 0.5, brightness 0.3, space 0.8, variation 0.2

section: peak
bars: 16
harmony: night-1
drums: drive-2
fill: snares-1
bass: roll-1
chords: push-1
arp: rise-1
lead: long-1
moods: energy 0.9, density 1, tension 0.6, brightness 0.9, space 0.5, variation 0.5

section: outro
bars: 8
harmony: VI | VII | i | i
bass: glide-1
chords: hold-1
arp: wave-1
moods: energy 0.2, density 0.4, tension 0.2, brightness 0.2, space 0.9, variation 0.1
`

function read(text: string, library?: Library): Item[] {
  const { items, problems } = readItems(text, library)
  if (problems.length > 0) throw new Error(formatProblems(problems, text))
  return items
}

/** The patterns and progressions of `OUTRUN_TEXT`. */
export const outrun: Library = makeLibrary(read(OUTRUN_TEXT))

/** The song of `SAMPLE_TEXT`, to be played with `outrun`. */
export const sampleSheet: SongSheet = ((): SongSheet => {
  const sheet = read(SAMPLE_TEXT, outrun).find((item) => item.kind === 'sheet')
  if (!sheet) throw new Error('SAMPLE_TEXT has no sheet')
  return sheet
})()
