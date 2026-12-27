---
"@heygrady/tone-core": patch
"@heygrady/solid-tone": patch
---

Fixed: sounds stay as they are when the browser interrupts audio and starts it again, for example for a phone call. Before, every setting was added once more each time, so sounds became higher, brighter and louder. A sound that is held while audio starts now begins only when everything is ready.
