# The song format

Music as text. There are three things to write: a **pattern** is what one part plays for a few bars, a **progression** is a row of chords, and a **sheet** is a whole song that uses them. A text can hold any number of them, one after the other.

A name has small letters, digits and `-`, such as `drive-1`. A remark goes in a line `note: …`, one for each item or section, anywhere among its lines. There are no other comments.

## Patterns

```text
pattern: example-drums
part: drums
note: Four on the floor, and an open hat that pulls into the next bar.

bar 1   1e+a 2e+a 3e+a 4e+a
kick    X... X... X... X...
snare   .... X... .... X..o
hat     x.xo x.xo x.xo x...
open    .... .... .... ..x-
```

- **A row is one bar of one voice: 4 groups of 4 signs.** Each sign is a step, a sixteenth note.
- The line over the rows is how a drummer counts: `3+` is the third sign of the third group.
- A longer pattern has its bars below each other, `bar 1`, `bar 2` and so on, up to a phrase. Each bar has the same rows, `.... .... .... ....` for a silent one. Leave out the voices that a pattern never uses.
- A sign with nothing after it is one step long, so a lone `x` is short. Each `-` makes it a step longer.
- A pattern repeats until its phrase is over. It can be shorter than the phrase, but not longer.
- `part` is `drums`, `fill`, `bass`, `chords`, `arp` or `lead`.

| Part | Rows | Signs |
| --- | --- | --- |
| `drums`, `fill` | `kick` `snare` `clap` `rim` `hat` `open` `tomhi` `tommid` `tomlo` `crash` `ride` `shaker` `tamb` `cowbell` | `x` hit, `X` loud, `o` soft, `-` goes on, `.` nothing |
| `chords` | `chord` | the same. The composer picks the notes of the chord |
| `bass`, `arp`, `lead` | `notes`, and if needed `octave` and `loud` | below |

Bass, arp and lead have a number where a note starts:

```text
pattern: example-bass
part: bass
in: chord
note: Long roots, and a slide from the fifth into the octave.

bar 1   1e+a 2e+a 3e+a 4e+a
notes   1--- --1. 1.1. 1.1.
loud    X... .... X... ..o.

bar 2   1e+a 2e+a 3e+a 4e+a
notes   1--- --1. 5--~ 8--~
```

- With `in: chord`, `1 3 5 7` are the notes of the chord that is on, and `8` is `1` an octave higher. `2 4 6` are the notes of the scale between them, and `9` is `2` an octave higher. A chord without a seventh plays `8` for `7`.
- With `in: key`, `1` to `7` are the steps of the scale, `8` and `9` go on above them, and they stay the same over every chord.
- `-` goes on with the note. `~` goes on and slides into the next note, so a note has to come right after it. At the end of the pattern that is its first note.
- `.` is a rest.
- `octave` has `^` for an octave up and `v` for an octave down. `loud` has `X` for loud and `o` for soft.
- **A mark is for one note, the one right over it.** To move four notes up, write `^^^^`. Everything else is `.`, which means as it is. Leave the row out of a bar that has no marks.

```text
pattern: example-lead
part: lead
in: key
note: Asks in the first bar, answers in the second, and leaves room.

bar 1   1e+a 2e+a 3e+a 4e+a
notes   3--. 4.5- ---- ..7.

bar 2   1e+a 2e+a 3e+a 4e+a
notes   5--- ---- 4-1- ....
octave  .... .... ..^. ....
```

**A fill** ends a phrase. It can use every drum. The groove plays until the first hit of the fill, and from there only the fill. `lands: crash` hits the crash on the first beat after it:

```text
pattern: example-fill
part: fill
lands: crash

bar 1   1e+a 2e+a 3e+a 4e+a
kick    .... .... .... x...
tomhi   .... .... .... xx..
tomlo   .... .... .... ..xX

pattern: example-fill-2
part: fill
lands: crash

bar 1   1e+a 2e+a 3e+a 4e+a
snare   .... .... .... xxxX
```

## Chords

Chords are numerals: capitals for major, small letters for minor. They count the steps of the song's own scale, so in A minor `VI` is F and `VII` is G, without a `b`. In C major, `bVII` is Bb.

An ending changes the chord: `5` `6` `7` `9` `maj7` `maj9` `add9` `sus2` `sus4` `dim` `dim7` `aug`, as in `V7` or `isus4`. In A minor `VI7` is F7, and `VImaj7` is Fmaj7.

`|` is between bars. A bar has 1, 2 or 4 chords, all equally long. Write a chord again if it goes on.

## Sheets

```text
progression: example-chords
mode: minor
harmony: i | VI | III | VII

sheet: example-song
style: outrun
key: A minor
tempo: 104
seed: 1984
phrase: 8
loop: drive

section: intro
bars: 8
harmony: i | i | VI | VII
bass: example-bass bars 5 to 8
moods: energy 0.2 to 0.5, density 0.4 to 0.7, tension 0.2, brightness 0.2 to 0.5, space 0.8 to 0.5, variation 0.1

section: drive
bars: 16
harmony: example-chords
drums: example-drums
fill: example-fill, example-fill-2
bass: example-bass
lead: example-lead bars 9 to 16
moods: energy 0.5 to 0.8, density 0.7 to 1, tension 0.3, brightness 0.5 to 0.8, space 0.5, variation 0.3
```

- `harmony` is the chords, or the name of a progression. They repeat until the section is full, and have to come out even.
- `phrase` is a number of bars. Patterns start again with each phrase, and the fill is at its end.
- `loop` is the section to go on with after the last one. Without it, the song ends.
- `seed` is any word or number, the take that is meant.

**A line for each part that plays:** `drums`, `fill`, `bass`, `chords`, `arp`, `lead`. A part without a line is silent in that section.

- `bars 9 to 16` lets a part play only in these bars, the first and the last one included. Bars count from 1 in every section. A part that comes in later joins its pattern where the pattern is by then, so 1, 5 and 9 are good places.
- `example-fill, example-fill-2` is a choice of patterns, for any part. Each phrase gets one of them, and never the same twice in a row. Give a fill two or three, so that phrases end differently. `bars` after a choice is for all of it.
- A fill plays at the end of each phrase that ends in its bars. With `bars 9 to 16` and phrases of 8, there is none in bar 8.

**All six moods** are in every section, from 0 to 1. `energy 0.5 to 0.8` moves in a straight line, from the start of the section to its end. Let a section begin where the one before ended, and the music flows.

| Mood | What it does |
| --- | --- |
| `energy` | How hard the notes are played. 0.5 is as written |
| `density` | How many notes are played. 1 is all. Notes on a beat, loud notes and the lead always are. 0.5 is half of the others: eighths first, then sixteenths, and soft ones last |
| `tension` | From 0.5 the chords get a seventh, from 0.75 a ninth as well |
| `variation` | How many repeats end differently. 0 is none, 0.3 about half, 1 all. The first time in each phrase is as written, and so is the first half of every repeat |
| `brightness`, `space` | Only the sound: open filters, and reverb and delay |

## What a seed changes

Another seed is another take of the same song. It changes:

- which pattern of a choice each phrase gets
- which repeats end differently, and how: turned around, an octave higher, with a gap, with an open hat
- in which inversion the chords are played

It never changes the chords, when a part plays, or the kick. At `variation 0` it changes only which fill plays, and other choices come in their written order.

## Before you hand it over

- Does every row have 4 groups of 4?
- Is every `loud` and `octave` mark under a number?
- Does every name in the sheet belong to a pattern for that part?
- Do all `bars` fit into their section?
- Does each section begin with the moods with which the one before ended?
