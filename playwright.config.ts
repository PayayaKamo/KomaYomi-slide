import { defineConfig } from '@playwright/test'
const baseURL = 'http://127.0.0.1:5291/'
const engine = process.env.PLAYWRIGHT_CHANNEL || 'chrome'
export default defineConfig({
  testDir: './e2e',
  timeout: 45_000,
  workers: 2,
  use: {
    baseURL,
    locale: 'en-US',
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
    ...(['webkit', 'firefox', 'chromium'].includes(engine)
      ? { browserName: engine as 'webkit' | 'chromium' | 'firefox' }
      : { channel: engine }),
  },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 5291 --strictPort',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
})
