import { mergeConfig } from 'vite-plus'
import { solidPackage } from '../../solid.config.ts'

export default mergeConfig(solidPackage(), {
  test: { setupFiles: ['../../test/webAudio.ts'] },
})
