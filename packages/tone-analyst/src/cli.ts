#!/usr/bin/env node
/**
 * The `studio` command.
 *
 * Solid has one build for servers, where nothing happens after the first run,
 * and one for browsers. The studio needs the second, so this asks for it before
 * anything else is loaded.
 */
import { registerHooks } from 'node:module'

registerHooks({
  resolve: (specifier, context, next) =>
    next(specifier, {
      ...context,
      conditions: ['browser', ...context.conditions],
    }),
})

const { main } = await import('./main.js')
// Tone.js has timers that would keep the program alive.
process.exit(await main(process.argv.slice(2)))
