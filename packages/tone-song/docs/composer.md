# The composer

`compose(sheet, library, seed, bars)` turns a [sheet](format.md) into clips: the real notes. This page says how a note comes about, and what the boxes that play it can count on.

## From a sheet to a note

1. **Find the bar.** The sheet says which section a bar is in. After the last section it goes on with the `loop` section, or there are no more notes.
2. **Pick the patterns.** Each phrase gets one pattern for each part. Where the sheet gives a choice, the seed picks, and never the same twice in a row.
3. **Lay the chords.** The harmony repeats until the section is full. High `tension` adds sevenths and ninths. A chord that is written twice in a row is one long chord.
4. **Voice the chords.** The chord part plays four notes for every chord, so that the voices move as little as possible.
5. **Take notes away** by `density`.
6. **Vary** some repeats, by `variation`.
7. **Find the pitch.** Each number becomes a note of the chord or the key, inside the range of its part.
8. **Set the loudness** by the signs and `energy`.
9. **Put in the fill,** and the hit that it lands on.

## Always the same

The same sheet, library, seed and bars give the same notes, on any machine and in any order. Bars 100 to 104 come out the same whether or not the hundred before were asked for.

There is no sequence of random numbers. Each decision has its own number, made from the seed, the section, how often the song has looped, the part and the bar. So a change stays where it is made: a new bass leaves the drums alone, and a longer intro leaves the verse alone. There are two exceptions, both at a border:

- A choice of patterns looks at the one before, so that nothing comes twice in a row.
- The last chords of a section, four at most, lead over to the first chord of the next one.

## Music that never ends

`compose` is for some bars of one sheet. A game wants music for as long as somebody plays:

```ts
import { startSong } from '@heygrady/tone-song'

const song = startSong(sheets, library, seed)
song.compose({ from: 0, to: 4 })
song.compose({ from: 4, to: 8 }, { density: 0.9, tension: 0.7 })
song.transitionTo('ember-1')
song.setSheets(otherSheets, { tempoBars: 8 })
song.findSheet(8)
song.findMoods(4.5)
song.findTempo(4)
```

- **The bars count up** and never start again. Keep one song through menus, rounds and pauses.
- **The sheets follow each other,** in the order of the list. The first time, each is played from its start, and after that from its `loop` section. Each round is a new take. The chords lead over from one sheet to the next. The tempo changes there too, so ask for it at every bar.
- **Dynamic transitions** (`transitionTo(target, options)` and `setSheets(sheets, options)`) switch cleanly at the next uncomposed phrase boundary (or `atBar`, rounded up to a phrase boundary). The outgoing chords lead smoothly into the first chord of the new sheet — even when cutting mid-section — and the tempo glides smoothly over `tempoBars` (default 8; 0 for an instant change). Rapid calls before the boundary replace the pending transition instead of piling up. `findSheet(bar)` returns the sheet active at any bar, and `findKey(bar)` returns `{ root, mode, pitchClass, scale }` so callers can play key-locked stingers.
- **Style re-interpretation** (`reinterpretSheet(sheet, style, options)`) transforms any sheet into another style preset (`outrun`, `ambient`, `dreamwave`, `darksynth`, `starlight`, `grid`, `nightdrive`) or custom `StyleProfile` — scaling tempo, shifting mood envelopes, transposing keys while preserving mode, dropping parts (such as drums for beatless `ambient`), dynamically restraining busy drums in calm sections (`grid`, `nightdrive`), and swapping patterns verified against `options.library`. The result is a plain `SongSheet` ready for `compose`, `startSong`, or `transitionTo`.
- **The game can set moods.** They take the place of what the sheet says, for whole phrases: a phrase that has begun stays as it is, and the next one follows. `brightness` and `space` change no note, and which inversion a chord has is always up to the sheet. `findMoods` always gives the moods of the sheet.
- **It remembers what it has played,** so a few bars cost the same after ten hours as at the start: about 0.2 ms for four bars on a fast computer. Only the first call takes some milliseconds, because nothing is warm yet. Make that call while the game loads.
- **It is plain data,** so all of it can run in a worker.

## The moods

The composer uses four of the six:

| Mood | In the notes | Left to the sound |
| --- | --- | --- |
| `density` | which notes of a pattern play | |
| `variation` | how many of the repeats change | |
| `tension` | sevenths and ninths in the chords | |
| `energy` | how hard the notes are played, from 20 below to 20 above the written loudness | everything else that makes music big |
| `brightness` | | all of it |
| `space` | | all of it |

A mood can move through a section. Then every note is played with the mood of its own moment: `energy` and `density` of its step, `tension` of the start of its chord, `variation` of the start of its repeat. `findMoods(sheet, bar)` gives all six at any place, also between bars, so that the sound can move along.

### Density

Notes on a beat and loud notes always play, and so does the whole lead: a melody with holes is another melody. All other notes of a pattern stand in a line, and `density` says how far along the line they play:

1. eighths between the beats
2. sixteenths, first the ones right before a beat
3. soft notes

Inside each group, the notes of the last beat come first and the ones of the first beat last. So notes come in one after the other, evenly from 0 to 1.

### Variation

The first time a pattern plays in a phrase, it plays as written. A pattern that is as long as the phrase plays as written the first time in the section. Of the repeats after that, some change:

| `variation` | Repeats that change |
| --- | --- |
| 0 | none |
| 0.1 | 2 in 10 |
| 0.3 | 5 in 10 |
| 0.5 | 7 or 8 in 10 |
| 1 | all |

A repeat keeps its first half, and does one thing in its second half:

| Part | What it does |
| --- | --- |
| Drums | Two soft snares between the others, an open hat before the next bar, or no hats in the last beat. The kick never changes |
| Bass | The notes off the beat jump an octave, go to the fifth, or rest at the end |
| Arp | Its notes backwards, an octave higher, or a step of the chord up or down |
| Lead | Its notes backwards, one or two steps up or down, or silence after the first one |
| Chords | A long chord is struck once more, softly. Of short ones, one rests |

Notes off the beat also get a little louder or softer in repeats. And as many rounds of the harmony as repeats are played in one of two other inversions.

## Voices

Each round of the harmony is voiced as a loop, also from its last chord back to its first. So the same chords sound the same, wherever they are. Where something else comes next, another inversion, richer chords or a new section, the last chords of the round are voiced again to lead there. In the sample song, no voice ever moves by more than four half steps.

## Two rules for pitches

- **A held note follows the chord.** When the chord changes under it, bass, arp and chords start it again with the new pitch. A held lead note stays, unless it would rub.
- **Nothing long rubs.** A note on a beat, or one longer than a step, moves a half step if it is right above a note of the chord. Short notes between the beats may pass through.

## What a player has to know

- **Bars** count from 0, and `to` is left out: `{ from: 0, to: 4 }` is the first four.
- **There is one clip for each part that plays** in these bars. A silent part has none. `effects` has none yet.
- **A note belongs to the clip in which it starts.** Its length can go past the end of the clip, so it has to ring on when the next clip starts.
- **Lengths** are whole steps, with one exception. **A slide is an overlap:** in bass, arp and lead, a note that lasts half a step into the next one slides there. Otherwise two notes of these parts never overlap.
- **Loudness** goes from 1 to 127. As written, soft is 50, normal 90 and loud 120.
- **Drums** have the numbers of General MIDI, in `DRUM_NOTES`: kick 36, snare 38, hat 42, open hat 46 and so on. Their length is 1 where nobody has drawn a longer one, so a crash must not be cut off when its note ends.
- **Ranges** are in `RANGES`: bass E1 to G3, chords D3 to E5, arp C3 to C7, lead G3 to G6. An instrument has to sound good over all of its range.
- `compose` and `startSong` throw when a sheet names something that the library does not have. `readItems` finds that first, and says where.
