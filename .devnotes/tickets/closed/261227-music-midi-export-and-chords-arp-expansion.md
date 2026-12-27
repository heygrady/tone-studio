---
title: Zero-dependency SMF MIDI exporter, Progression.role, and chords/arp expansion
status: closed
track: music
created: 2026-12-27
updated: 2026-12-27
---

`tone-song` supports importing Standard MIDI files (`importMidiPattern`) but has no `exportMidi` writer for DAW round-tripping. `assembleSong` also classifies progressions by name prefix (`period-`, `borrow-`, `slow-`), and `chords.txt` (10) and `arp.txt` (13) lag behind the 52-bass / 40-drum vocabulary.

## Done when

- [ ] `exportMidi(clips, { tempo, name })` in `packages/tone-song/src/exportMidi.ts` writes valid Format 1 Standard MIDI bytes (`Uint8Array`) with zero dependencies, exported from `@heygrady/tone-song`.
- [ ] `Progression.role` replaces string-prefix matching in `assembleSong`.
- [ ] `chords.txt` (+8 rhythmic comping patterns) and `arp.txt` (+10 distinct figures) expanded, wired into `STYLE_BLUEPRINTS`, and re-packed into `src/outrun.ts`.
- [ ] Round-trip unit tests verify `exportMidi` → `importMidiPattern`.

## Log

- 2026-12-27: Filed from 1.0 end-to-end domain review (Lane 1).

- 2026-12-27: Done in 1.0.0.
