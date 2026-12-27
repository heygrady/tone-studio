import { defineConfig } from 'vite-plus'
import { libraryBuild } from '../../pack.config.ts'

/** The build of Solid that has reactivity in Node too. */
const conditions = ['browser', 'development']

export default defineConfig({
  pack: { ...libraryBuild, platform: 'node' },
  resolve: { conditions },
  ssr: { resolve: { conditions } },
})
