# Track: audio

**Purpose:** clean, quick sound for any web app, from two small packages. **Status:** active.

## Scope

`tone-core` plays sounds by name with Tone.js. `solid-tone` makes them SolidJS components. This track also has the tools and the releases of the repo.

Read first: [how a sound is played](../../packages/tone-core/docs/playback.md), [writing a component](../../packages/solid-tone/docs/components.md), [testing sound](../../docs/testing.md) and the [development guide](../../development.md).

Code: `packages/tone-core`, `packages/solid-tone`, and the files in the root.

## Now

- Publish the first versions since the split ([261225-audio-first-release](../tickets/open/261225-audio-first-release.md)). [Hexagonoids](https://github.com/heygrady/hexagonoids) is waiting for them.

## Decisions

- **2026-12-25:** the packages are split by what an app needs. [Architecture](../../docs/architecture.md) has the reasons.
- **2026-12-25:** Tone.js stays at one exact version. An upgrade is its own ticket, with a listening test.
- **2026-12-25:** no outside users yet, so an API can change without an alias.

## Backlog

- Parked: a newer Web Audio engine for the tests ([261225-audio-web-audio-in-node](../tickets/parked/261225-audio-web-audio-in-node.md)).
