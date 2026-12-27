# @heygrady/tone-core

## 1.1.0

### Minor Changes

- d05212c: `renderChannels` records in stereo, or with more channels, and can wait until everything is ready to play.

### Patch Changes

- 3fcd0fc: A recording from `renderOffline` no longer changes afterwards. In Node, its samples were memory that the audio engine used again.

## 1.0.1

### Patch Changes

- 03987f9: Fixed: sounds stay as they are when the browser interrupts audio and starts it again, for example for a phone call. Before, every setting was added once more each time, so sounds became higher, brighter and louder. A sound that is held while audio starts now begins only when everything is ready.

## 1.0.0

### Major Changes

- d88a141: This is a new package under an old name. It plays Tone.js sounds by name, without lost hits, clicks or clipping, and it works without a framework. Tone.js loads on the first key press, click or touch.

  The maths helpers that had this name are now in `tone-math`, which is not published.

  It has ES modules only, for Node 24.
