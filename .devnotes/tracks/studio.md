# Track: studio

**Purpose:** what a music app needs on top of single sounds: a mixer, a sequencer and a way to use them together. **Status:** waiting for the first release of `tone-core` and `solid-tone`.

## Scope

`tone-mixer`, `tone-sequencer`, the planned `tone-session`, and an editor app that shows them working.

Read first: [the mixer](../../packages/tone-mixer/docs/mixer.md), [how notes are planned](../../packages/tone-sequencer/docs/planning.md) and the [architecture](../../docs/architecture.md).

Code: `packages/tone-mixer`, `packages/tone-sequencer`.

## Now

Nothing is running. The order is:

1. Fix effects inside a `Track` ([261225-studio-effect-inside-track](../tickets/open/261225-studio-effect-inside-track.md)). It changes how a mix sounds, so it comes before anything is built on top.
2. Build `tone-session` ([261225-studio-tone-session](../tickets/open/261225-studio-tone-session.md)).
3. Release the packages that `tone-session` needs ([261225-studio-first-release](../tickets/open/261225-studio-first-release.md)).

## Decisions

- **2026-12-25:** the mixer and the sequencer do not import each other. They share a track's ID through a context in `solid-tone`.
- **2026-12-25:** the instrument presets are in the mixer, because they describe levels, sends and insert effects.

## Backlog

- Parked: an editor app ([261225-studio-editor-app](../tickets/parked/261225-studio-editor-app.md)).
