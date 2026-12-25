/**
 * Gives Tone.js a real Web Audio engine in Node, so tests can listen to what a
 * component plays instead of checking calls on a mock.
 */
import * as webAudio from 'node-web-audio-api'

const scope = globalThis as unknown as Record<string, unknown>
scope.window ??= globalThis
for (const [name, value] of Object.entries(webAudio)) {
  if (/^[A-Z]/.test(name)) scope[name] ??= value
}

// Tone.js cancels its drawing loop when a context closes.
scope.cancelAnimationFrame ??= () => {}
