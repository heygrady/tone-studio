# The composer

`compose(sheet, library, seed, bars)` turns a [sheet](format.md) into clips: the real notes. This page says how a note comes about, and what the boxes that play it can count on.

## From a sheet to a note

1. **Find the bar.** The sheet says which section a bar is in. After the last section it goes on with the `loop` section, or there are no more notes.
2. **Lay the chords.** The harmony repeats until the section is full. High `tension` adds sevenths and ninths. A chord that is written twice in a row is one long chord.
3. **Voice the chords.** The chord part plays four notes for every chord. They are picked for a whole round of the harmony at once, so that all voices move as little as possible, also from the last chord back to the first.
4. **Repeat the patterns.** Each starts with the phrase and repeats until the phrase ends.
5. **Take notes away** by `density`.
6. **Vary** what is left by `variation`, but not the first time in a phrase.
7. **Find the pitch.** Each number becomes a note of the chord or the key, inside the range of its part.
8. **Set the loudness** by the signs and `energy`.
9. **Put in the fill,** and the hit that it lands on.

## Always the same

The same sheet, library, seed and bars give the same notes, on any machine and in any order. Bars 100 to 104 come out the same whether or not the hundred before were asked for.

There is no sequence of random numbers. Each decision has its own number, made from the seed, the section, how often the song has looped, the part and the step. So a change stays where it is made: a new bass leaves the drums alone, and a longer intro leaves the verse alone.

## The moods

The composer uses four of the six:

| Mood | In the notes | Left to the sound |
| --- | --- | --- |
| `density` | which notes of a pattern play | |
| `variation` | how often a note changes | |
| `tension` | sevenths and ninths in the chords | |
| `energy` | how hard the notes are played, from 20 below to 20 above the written loudness | everything else that makes music big |
| `brightness` | | all of it |
| `space` | | all of it |

What `variation` can do, at most at 1:

| Part | Change |
| --- | --- |
| Drums | One in five hits rests, and hats and snare get soft extra hits where density allows them. The kick never changes |
| Bass | One in three notes jumps to the octave, or back to the root |
| Arp | One in three notes takes the next note of the chord, or two steps up or down in the key |
| Lead | One in four notes takes the next note of the chord or the key |
| Chords | One in five short chords rests |

Only notes that are not loud and not on a beat ever change.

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
- `compose` throws when the sheet names something that the library does not have. `readItems` finds that first, and says where.
