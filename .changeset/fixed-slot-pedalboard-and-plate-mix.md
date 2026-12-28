---
'@heygrady/tone-session': minor
---

Replace recursive `<InsertChain>` in `<RigConsole>` with a permanent fixed-slot bypassable pedalboard (`ChannelFxRack`: `HPF → LPF → Chorus`) so rig swaps that change inserts never unmount channel instruments or WASM `AudioWorkletNode`s. Wire the `plate` aux return send into `defaultMixEngineer` so `space` sweeps and `filter-wash`/`ambient-bridge` transitions dynamically crossfade Hall vs Plate, and add a Node 24 multi-rig node-churn soak test.
