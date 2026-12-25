import { defineConfig } from 'vite-plus'

import { libraryBuild } from '../../pack.config.ts'

export default defineConfig({
  pack: libraryBuild,
  test: { setupFiles: ['../../test/webAudio.ts'] },
})
