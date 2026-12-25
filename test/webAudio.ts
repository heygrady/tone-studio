/**
 * Gives Tone.js a real Web Audio engine in Node, so tests can listen to what a
 * component plays instead of checking calls on a mock.
 */
import * as webAudio from 'node-web-audio-api'

const scope = globalThis as unknown as Record<string, unknown>
scope.window ??= globalThis

// No speaker: a CI machine has no sound card, and nobody wants to hear the tests.
// TypeScript's own types do not have `sinkId` yet.
const silent: AudioContextOptions & { sinkId: { type: 'none' } } = {
  sinkId: { type: 'none' },
}
scope.AudioContext ??= class extends webAudio.AudioContext {
  constructor(options?: AudioContextOptions) {
    super({ ...silent, ...options })
  }
}
for (const [name, value] of Object.entries(webAudio)) {
  if (/^[A-Z]/.test(name)) scope[name] ??= value
}

// Tone.js cancels its drawing loop when a context closes.
scope.cancelAnimationFrame ??= () => {}
