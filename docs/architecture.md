# Architecture

## Who depends on whom

```text
              app     tone-analyst          the editor, the studio command
                 \   /
              tone-session
             /       |       \
  tone-sequencer  tone-rack  tone-mixer     the studio
             \       |       /
                solid-tone                  components
                     |
                tone-core                   playback
```

`tone-song`, `tone-harmony`, `tone-rhythm`, `tone-midi` and `tone-math` stand beside this. They are plain functions, and know neither Tone.js nor SolidJS. `tone-song` is on top of the other four.

- Dependencies only point down. A cycle is an error.
- `tone-sequencer`, `tone-rack` and `tone-mixer` do not know each other. `tone-session` joins them behind one simple API.
- They may also use `tone-core` directly.
- `tone-analyst` is for Node. Nothing that runs in a page may import it.

## Where new code goes

1. Can it be written without Tone.js? Put it in the plain package for its subject.
2. Does it need Tone.js, but not SolidJS? Put it in `tone-core`.
3. Is it a component, a context or a hook? Put it in the lowest package that has what it needs, and keep it thin. A component reads props, calls plain code and cleans up.

## Why it is split like this

All of it was once one package. An app that only needed sound effects had to take a mixer, a sequencer and song generators with it, and playback did not work without SolidJS. The split follows what an app needs:

- **Playback is alone** in `tone-core`, so that any app can use it.
- **The mixer sees no notes,** and the sequencer hears no sound. Each can be used alone.
- **What they pass on is plain data.** `Midi`, `Clip` and `Part` are in `tone-midi`, which every package may import. So no box needs to import another one.
- **The presets are in `tone-mixer`** until the live room, `tone-rack`, has taken them.

[The studio](studio.md) says what each package will do, and names one more: `tone-song`.

## What every package keeps to

- **One Tone.js version.** Every package pins the same exact version. The pitch range of `MembraneSynth` means something else in older versions, and a range such as `^` can install development builds.
- **ES modules only.** `dist` has one file for each source file, so an app loads only what it imports.
- **The page loads little.** Anything that runs before the first click must not import Tone.js.
