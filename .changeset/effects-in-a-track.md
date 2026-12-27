---
"@heygrady/solid-tone": major
---

A component always connects to the one around it. Before, a track took the sound of everything inside it directly, and left out the effects on the way.

- Removed: `RoutingContext`, `useRouting` and `useTrackId`. A component that wants the sound of its children provides `AudioContext`.
- Removed from `InstrumentRegistry` and `SourceRegistry`: the track of each entry, `getForTrack`, `getTrackForNode` and `getAssociationsCount`.
