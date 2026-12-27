---
'@heygrady/tone-song': minor
'@heygrady/tone-session': minor
---

Composition architecture upgrades: declarative song forms, 8-bar cadence periods, structural interlocking, pluggable genre packs, and per-song timbral DNA:

- **@heygrady/tone-song**: Four declarative `FormBlueprint`s (`progressive`, `verse-chorus`, `ambient-drift`, `driving-opener`), 32 progressions with 8-bar antecedent/consequent cadence periods, modal interchange, and varying harmonic rhythm, opt-in structural interlocking (`interlock: true` for melody-aware chord voicing, lead-arp hocket, and kick-locked bass), and pluggable genre packs at `@heygrady/tone-song/packs`.
- **@heygrady/tone-session**: Per-song deterministic Timbral DNA (`mutateRig`, exported from `@heygrady/tone-session` and `@heygrady/tone-session/rigs`), `timbreDna?: boolean | number` and `interlock?: boolean` props on `<Soundtrack>`.
