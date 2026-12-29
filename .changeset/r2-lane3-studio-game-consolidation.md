---
"@heygrady/tone-session": minor
---

Consolidate `<DjSoundtrack>` with `DjController` (`onController`), `autoRotate`, `initialTrack`, `pack`, `mutedParts`, `soloPart`, and `onHealthSnapshot`; wire native `<Channel solo>` across `rig.parts` and `rig.layers` in `RigConsole`; wire `grooveForStyle` + `resolveBarMixState` into `songSession`; and replace wildcard re-exports in `rigs/index.ts` with explicit named exports.
