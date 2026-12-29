---
title: Wave 1 — DJ transitions, Camelot modal fix, rig rebalance & deferred voice retire
status: open
track: studio
created: 2026-12-29
updated: 2026-12-29
---

Research audit (Thicket C) found transition glitches and mix-hierarchy drift between tracks:

1. `rigs/*.ts` sit `bass` too high (`+0.5..+2.5 dB`) and `arp` too low (`-7.0 dB`), with `outrun.ts` master `+1.5 dB` louder than the other 4 rigs.
2. `packages/tone-dj/src/camelot.ts` maps `dorian`, `lydian`, `mixolydian`, and `phrygian` to parallel tonics instead of their true key signatures.
3. `HANDOFF_LEAD_BARS = 4` flips `DjSoundtrack`'s seed 4 bars early (double `mutateRig` swap), and `dj.targetMoods()` is not wired as fallback moods.
4. `RigConsole` synchronously disposes Track A synths 300 ms before beat 1 of Track B, and `Soundtrack` step-jumps `delayTempo` mid-glide causing `PingPongDelay` chirps.

## Done when

- [ ] All 5 `rigs/*.ts` rebalance `bass` beneath the mix, lift `arp`/`chords`, and unify `outrun.ts` `master.level` to `-5.5 dB`.
- [ ] `camelot.ts` maps all modes by true key signature with unit tests.
- [ ] `DjSoundtrack` holds active track `seed`/`rigId` until switch boundary and wires `dj.targetMoods()`.
- [ ] Retiring voices use `reconfigure()` or a release grace fade, and `delayTempo` avoids mid-glide pitch chirps.

## Log

- 2026-12-29: Filed from Thicket C audit; Wave 1 implementation in flight on `feat/wave1-dj-and-rigs`.
