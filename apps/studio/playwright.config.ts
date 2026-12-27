import { defineConfig, devices } from '@playwright/test'

const url = 'http://localhost:4351'

export default defineConfig({
  testDir: 'test',
  workers: 1,
  reporter: 'list',
  use: { ...devices['Desktop Chrome'], baseURL: url },
  webServer: { command: 'vp preview', url },
})
