/**
 * Gives Tone.js a real Web Audio engine in Node, without a speaker. Import it
 * before anything that imports Tone.js.
 */
import * as webAudio from 'node-web-audio-api'

const scope = globalThis as unknown as Record<string, unknown>
scope.window ??= globalThis

// A CI machine has no sound card, and nobody wants to hear the tests.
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
