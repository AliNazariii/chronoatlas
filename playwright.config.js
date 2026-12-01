import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: './tests/browser',
  workers: 2,
  timeout: 60000,
  expect:{timeout:10000},
  use: {
    baseURL: process.env.ATLAS_URL || 'http://127.0.0.1:49127',
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
  },
  webServer: process.env.ATLAS_URL
    ? undefined
    : {
        command: 'npm run dev -- --port 49127 --strictPort',
        url: 'http://127.0.0.1:49127',
        reuseExistingServer: !process.env.CI,
      },
  reporter: 'list',
})
