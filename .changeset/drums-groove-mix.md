---
'@heygrady/tone-sequencer': patch
'@heygrady/tone-session': minor
---

Add style-aware `grooveForStyle` swing and optional `backbeatDelayMs` snare/clap pocket delay (`+4..+7ms` on beats 2 & 4). Add `drums` to `CAST_POOLS` and deterministic per-song drum room archetypes (`dry-tight`, `vintage-plate`, `big-80s-hall`) in `timbreDna`. Add Verse→Chorus drum punch lift (`+0.08` tone, `+1.5 dB` plate) and `'riser-drop'` DJ HPF drum sweep using the permanent `ChannelFxRack` HPF slot in `mixEngineer`.
