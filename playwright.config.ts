import { defineConfig } from '@playwright/test'
const port = Number(process.env.PLAYWRIGHT_PORT ?? 5291)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Invalid PLAYWRIGHT_PORT')
const baseURL = 'http://127.0.0.1:' + port + '/'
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
    env: { KYS_E2E: '1' },
    command: 'npm run dev -- --host 127.0.0.1 --port ' + port + ' --strictPort',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
})
