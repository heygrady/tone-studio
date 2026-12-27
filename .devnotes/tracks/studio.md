# Track: studio

**Purpose:** what a music app needs on top of single sounds: a mixer, a sequencer and a way to use them together. **Status:** active.

## Scope

`tone-sequencer` (the control room), `tone-rack` (the live room), `tone-mixer` (the console), `tone-session` (all of it, from a file), `tone-analyst` (the `studio` command) and the editor app.

Read first: [the studio](../../docs/studio.md), which says what each box is for. Then [the mixer](../../packages/tone-mixer/docs/mixer.md), [how the control room works](../../packages/tone-sequencer/docs/sequencer.md) and the [architecture](../../docs/architecture.md).

Code: `packages/tone-{sequencer,rack,mixer,session,analyst}` and `apps/studio`.

## Now

1. The owner plays the one sound ([261226-studio-one-sound](../tickets/open/261226-studio-one-sound.md)) and compares two mixes ([261225-studio-effect-inside-track](../tickets/open/261225-studio-effect-inside-track.md)). Both are built.
2. The full rig ([261226-studio-full-rig](../tickets/open/261226-studio-full-rig.md)), and the reports grow with it ([261226-studio-tape-and-analyst](../tickets/open/261226-studio-tape-and-analyst.md)).
3. Last, a release ([261225-studio-first-release](../tickets/open/261225-studio-first-release.md)).

The editor app grows with each of them ([261226-studio-editor-app](../tickets/open/261226-studio-editor-app.md)).

## Decisions

- **2026-12-26:** every box is one of a real studio, has one job and passes on one kind of thing. Equipment is components, music is data. [The studio](../../docs/studio.md) has the list.
- **2026-12-26:** sound flows by nesting, and there is no other way. An instrument stands inside its channel, and an effect goes around what it works on.
- **2026-12-26:** the old sequencer and mixer were replaced, and not repaired. They planned bars ahead and shared one list for the whole page.
- **2026-12-25:** the mixer and the sequencer do not import each other. Changed on 2026-12-26: they shared a track's ID, and now the patch bay joins them.
- **2026-12-25:** the instrument presets are in the mixer, because they describe levels, sends and insert effects. Changed on 2026-12-26: a profile is the sound alone and goes to `tone-rack`. Levels and sends belong to the rig.
