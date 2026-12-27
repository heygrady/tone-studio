# The studio

What this repo is becoming: a whole synthwave studio in code. A person uses it in an editor app, a coding agent uses it from the command line, and a game plays it live. All three work on the same thing, a **song sheet**, which is plain data.

This page says what each box is for. Not all of them exist yet: the [studio track](../.devnotes/tracks/studio.md) has the state.

## The rule

Every box is something you could point at in a real studio. It has one job, and it passes on exactly one kind of thing:

- **writing**: data, no time and no sound
- **MIDI**: notes in time
- **sound**

If a box needs two of them on its way out, it is two boxes.

## The writing room: writing

| Box | Job |
| --- | --- |
| Style card | The rules of one genre: tempo, forms, chord families, grooves, sounds, mix |
| Pattern library | Drums, bass, arpeggios, chord rhythms, motifs, fills. In steps of the chord, not in fixed notes, so one pattern fits any key |
| Song sheet | Style, key, tempo and sections. A section has chords, patterns for each part, and the six moods, which can move through it |
| Composer | Takes a sheet, the library and a seed, and gives clips: the real notes. The same input always gives the same notes. It writes a few bars at a time, so it can go on forever |

The six moods are energy, density, tension, brightness, space and variation, each from 0 to 1. There are no others, and no box has its own names for them.

## The control room: MIDI

| Box | Job |
| --- | --- |
| Clock | Tempo, bar and phrase. There is one, and only the sheet sets it |
| Sequencer | Plays clips: sends MIDI at the right time |
| Keyboard | Computer keys, keys on the screen or a MIDI keyboard. Sends the same MIDI as the sequencer |
| Patch bay | Which part goes to which instrument. The parts are drums, bass, chords, arp, lead and effects |
| Mix engineer | The only one who turns knobs while music plays. Turns the moods into slow moves of knobs, sends and faders |

## The live room: MIDI in, sound out

| Box | Job |
| --- | --- |
| Instrument | Has a profile and four knobs: tone, decay, color and space. The knobs go from 0 to 1 and mean the same on every instrument. Knows nothing of chords, songs or its volume in the mix |
| Drum machine | One instrument for all drums, with a second output that goes up and down with the kick |
| Pedal | An effect that belongs to one sound, such as chorus or distortion |

## The console: sound in, sound out

| Box | Job |
| --- | --- |
| Channel | One strip for each sound: level, pan, mute and sends. It never sees a note. Solo comes with the second channel |
| Group | Channels that are mixed together, such as all drums |
| Return | One reverb and one delay for everybody, so that all of it stands in the same room |
| Ducker | The kick pushes the bass and the pads down for a moment. It listens to the drum machine, not to notes |
| Master | The last fader, a ceiling and meters. Nothing gets to the speakers another way |
| Tape machine | Records the mix and each channel alone, faster than real time. Also without a browser |

## Around the studio

| Box | Job |
| --- | --- |
| DJ | Only for endless music. Picks the next section and the way to it, and changes the sheet at the start of a phrase |
| Analyst | Listens to the tape and reports what can be measured. `studio check` is its command |

## One key press

1. You press a key. The keyboard sends "note on, 45, loudness 100" for the part "bass".
2. The patch bay gives it to the bass synth, and the instrument makes the sound.
3. The sound goes through its channel and group, the returns and the master, to the speakers.
4. You let go: "note off".

The sequencer does the same from step 2 on. So does the tape machine, which has a file where the speakers are.

## Contracts

```ts
type Midi =
  | { kind: 'on'; part: Part; at: Seconds; note: number; loudness: number }
  | { kind: 'off'; part: Part; at: Seconds; note: number }
type Clip = { part: Part; bars: number; notes: { step: number; length: number; note: number; loudness: number }[] }

interface Instrument { play(midi: Midi): void; turn(knob: Knob, value: number, over?: Seconds): void; output: ToneAudioNode; dispose(): void }

type Session = { tempo: number; clips: Clip[]; rig: Rig; moods?: SoundMoods[] } // all that the studio needs

compose(sheet: SongSheet, library: Library, seed: Seed, bars: Range): Clip[] // no sound, no clock
record(session: Session): Promise<{ mix: Sound; parts: Record<Part, Sound>; pushed: Sound }> // the tape machine
```

They are a start. When building shows that one is wrong, change it here in the same commit.

- `Midi`, `Clip` and `Part` are in `tone-midi`, so that every box can import them and none has to import another box.
- `Midi` has no bend and no control. Nothing sends them yet. Knobs have `turn`, and the mix engineer uses that.
- Whoever starts a note ends it. Nothing is sent before the browser has started audio.
- `Session` is what is on disk today, as JSON: [the format](../packages/tone-session/README.md#a-session). A song sheet will be composed into one.
- The strips of the console are components with these settings as props. They find each other by name, and have no interface of their own.

## Equipment is components, music is data

SolidJS is right for the equipment: what stands in the room, and how it is plugged together. It is wrong for the music. Notes, patterns and songs are data, so that an app, an agent and a game can all read and write them.

```tsx
<Clock tempo={104} playing />
<Sequencer clips={clips()} to={patchBay} />
<Console>
  <Master>
    <Group name="rhythm">
      <Channel name="drums" level={-4}>
        <DrumMachine profile="gated-80s" plug={toDrums} />
      </Channel>
      <Channel name="bass" sends={{ reverb: -24 }}>
        <Synth profile="rolling-saw" plug={toBass} />
      </Channel>
    </Group>
    <Channel name="chords" sends={{ reverb: -12 }}>
      <Chorus><Synth profile="warm-pad" plug={toChords} /></Chorus>
    </Channel>
    <Reverb wet={1}><Return name="reverb" /></Reverb>
  </Master>
</Console>
```

**Sound goes from the inside out.** Everything connects to what is around it, and there is no other way. So an instrument stands inside its channel, a pedal goes around its instrument, and the reverb goes around the return where the sends arrive. MIDI goes through the patch bay.

The rig is data too. `<Studio session={session}>` builds all of the above from it, and so does the command line. So an agent works on what a person hears.

## Words

These had several meanings before, so no box is called that: arranger, conductor, planner, player, engine, scene. A **track** is not a box either. It is a row in the editor that shows a part, its instrument and its channel together.

## Packages

| Package | Room |
| --- | --- |
| `tone-song` (new) | The writing room. Plain functions and data, with `tone-harmony` and `tone-rhythm` |
| `tone-sequencer` | The control room |
| `tone-rack` (new) | The live room. The instruments and their profiles come out of `tone-mixer` |
| `tone-mixer` | The console |
| `tone-session` (new) | The whole studio from a file, and the tape machine |
| `tone-analyst` (new) | The analyst, and the `studio` command. Only for Node, so that a game does not get its tools |
