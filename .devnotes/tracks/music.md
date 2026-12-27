# Track: music

**Purpose:** make real music with these packages. **Status:** active.

## Scope

Patterns, song sheets, the composer, and the sessions in which people and agents make music with them. The packages for theory and rhythm are here too, because music code is what uses them.

Read first: [the studio](../../docs/studio.md), then the READMEs of [`tone-harmony`](../../packages/tone-harmony/README.md) and [`tone-rhythm`](../../packages/tone-rhythm/README.md). For writing music: [the format](../../packages/tone-song/docs/format.md).

Code: `packages/tone-song`, `packages/tone-harmony`, `packages/tone-rhythm`, `packages/tone-midi`, `packages/tone-math`. The older music code is kept privately, and ideas are taken from it one by one ([261225-music-parked-code](../tickets/parked/261225-music-parked-code.md)).

## Now

1. The song sheet, patterns and composer ([261226-music-song-sheet](../tickets/open/261226-music-song-sheet.md)). They are built. What is left is to hear whether two seeds sound like two takes of a song.
2. Sessions in which an agent makes music in several turns ([261226-music-agent-sessions](../tickets/open/261226-music-agent-sessions.md)). It needs the recordings and reports of the [studio track](studio.md).
3. The first style, up to a song of two minutes ([261226-music-first-style](../tickets/open/261226-music-first-style.md)).
4. Endless music ([261226-music-endless](../tickets/open/261226-music-endless.md)), and then the soundtrack in Hexagonoids ([261226-music-in-hexagonoids](../tickets/open/261226-music-in-hexagonoids.md)).

## Decisions

- **2026-12-26:** the goal is a soundtrack that is composed while it plays. So the tools are made for an agent and a person alike, on the same text. Before, the order was to write a whole song by hand first.
- **2026-12-26:** the text is the source. The app and an agent save the same text, and everything that belongs to it, remarks too, is data.
- **2026-12-26:** the owner's ear decides what gets into the library. Measurements only keep out what is broken.
