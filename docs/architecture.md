# Architecture

## Who depends on whom

```text
          tone-session (planned)
           |          |
      tone-mixer   tone-sequencer        music
           |          |
           solid-tone                    components
               |
           tone-core                     playback
```

`tone-song`, `tone-harmony`, `tone-rhythm`, `tone-midi` and `tone-math` stand beside this. They are plain functions, and know neither Tone.js nor SolidJS. `tone-song` is on top of the other four.

- Dependencies only point down. A cycle is an error.
- `tone-mixer` and `tone-sequencer` do not know each other. `tone-session` will join them behind one simple API.
- `tone-mixer` and `tone-sequencer` may also use `tone-core` directly.

## Where new code goes

1. Can it be written without Tone.js? Put it in the plain package for its subject.
2. Does it need Tone.js, but not SolidJS? Put it in `tone-core`.
3. Is it a component, a context or a hook? Put it in the lowest package that has what it needs, and keep it thin. A component reads props, calls plain code and cleans up.

## Why it is split like this

All of it was once one package. An app that only needed sound effects had to take a mixer, a sequencer and song generators with it, and playback did not work without SolidJS. The split follows what an app needs:

- **Playback is alone** in `tone-core`, so that any app can use it.
- **The mixer does not know the tempo.** `Studio` holds levels, not time. A mixer that needs a sequencer could not be used alone.
- **The sequencer does not know the mixer.** It asks for the ID of the track around it, and plays the instruments that are listed under that ID. The track gives its ID through a context in `solid-tone`, which both may import.
- **The presets are in `tone-mixer`,** because they describe levels, sends and insert effects, and only the mixer has those.

A SolidJS app that mixes and sequences needs four packages until `tone-session` exists. [The studio](studio.md) says what each package will do, and names two more: `tone-song` and `tone-rack`.

## What every package keeps to

- **One Tone.js version.** Every package pins the same exact version. The pitch range of `MembraneSynth` means something else in older versions, and a range such as `^` can install development builds.
- **ES modules only.** `dist` has one file for each source file, so an app loads only what it imports.
- **The page loads little.** Anything that runs before the first click must not import Tone.js.
