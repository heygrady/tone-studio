---
'@heygrady/tone-core': patch
---

Expose `contextTime`, `contextTimeAdvancing`, `destinationMuted`, and `destinationVolumeDb` in `AudioHealthSnapshot` / `AudioHealthEvent`, and add `'clock-frozen'` detection with rate-limited `suspend().then(resume)` recovery in `createAudioMonitor`.
