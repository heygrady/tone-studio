---
title: Move node-web-audio-api past 2.2.0
status: parked
track: audio
created: 2026-12-25
updated: 2026-12-25
---

Reopen: when `node-web-audio-api` has a version newer than 2.3.0.

The tests render real audio in Node with `node-web-audio-api`. It is held at 2.2.0, because in 2.3.0 reading `context.listener` throws, and Tone.js reads it when it starts. No app uses this package, only the tests.

## Done when

- [ ] A newer version is in the `catalog` of `.yarnrc.yml`, and every sound test passes with it.

## Log

- 2026-12-25: tried 2.3.0 and went back.
