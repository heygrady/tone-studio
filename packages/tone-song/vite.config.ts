import { defineConfig } from 'vite-plus'

import { libraryBuild } from '../../pack.config.ts'

export default defineConfig({
  // Only `src/files.ts` uses Node. The main entry runs anywhere.
  pack: { ...libraryBuild, deps: { neverBundle: [/^node:/] } },
})
