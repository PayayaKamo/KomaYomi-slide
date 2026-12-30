import { defineConfig } from '@playwright/test'
const port = Number(process.env.PLAYWRIGHT_PORT ?? 5291)
if (!Number.isInteger(port) || port < 1 || port > 65535) throw Error('Invalid PLAYWRIGHT_PORT')
const baseURL = 'http://127.0.0.1:' + port + '/'
const engine = process.env.PLAYWRIGHT_CHANNEL || 'chrome'
const macWebKit = process.platform === 'darwin' && engine === 'webkit'
export default defineConfig({
  testDir: './e2e',
  // Cold WebKit launches on hosted macOS machines include the browser and
  // media processes. Keep all assertions while allowing for that first launch.
  timeout: macWebKit ? 120_000 : 45_000,
  expect: { timeout: macWebKit ? 12_000 : 5_000 },
  reporter: process.env.CI ? 'list' : undefined,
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
