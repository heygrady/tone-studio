import solid from '@solidjs/vite-plugin'
import { defineConfig } from 'vite-plus'
import { libraryBuild } from './pack.config.ts'

/** Compiled to run in a page. The default for Node is server rendering. */
const compile = () => solid({ solid: { generate: 'dom' }, refresh: false })
/** The build of Solid that reports mistakes, and has reactivity in Node too. */
const conditions = ['browser', 'development']

/** The Vite+ config of a package that uses Solid. */
export const solidPackage = () =>
  defineConfig({
    plugins: [compile()],
    pack: { ...libraryBuild, plugins: [compile()] },
    resolve: { conditions },
    ssr: { resolve: { conditions } },
    test: {
      environment: 'node',
      exclude: ['**/node_modules/**', '**/test/e2e/**'],
      setupFiles: [`${import.meta.dirname}/test/noDiagnostics.ts`],
    },
  })
