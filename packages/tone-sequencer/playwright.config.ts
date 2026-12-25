import { defineConfig, devices } from '@playwright/test'

const e2eHost = process.env.E2E_HOST ?? '127.0.0.1'
const e2ePort = process.env.E2E_PORT ?? '5174'
const e2eBaseUrl = `http://${e2eHost}:${e2ePort}`

export default defineConfig({
  testDir: './test/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : '50%',
  reporter: 'html',

  use: {
    trace: 'on-first-retry',
    launchOptions: {
      args: [
        '--use-fake-ui-for-media-stream',
        '--use-fake-device-for-media-stream',
        '--autoplay-policy=no-user-gesture-required',
      ],
    },
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], baseURL: e2eBaseUrl },
      testMatch: /sequencer\.spec\.ts$/,
    },
  ],

  webServer: [
    {
      command: `vp dev -c test/e2e/harness/vite.config.ts --host ${e2eHost} --port ${e2ePort}`,
      url: e2eBaseUrl,
      reuseExistingServer: false,
      timeout: 120000,
    },
  ],
})
