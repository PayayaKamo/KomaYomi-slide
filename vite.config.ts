import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
export default defineConfig({
  base: './',
  plugins: [react()],
  // Creating a trace or editing unrelated files must not reload a running test.
  server: process.env.KYS_E2E ? { hmr: false, watch: null } : {},
  test: { include: ['tests/**/*.test.ts'] },
  build: { target: ['es2022', 'safari16.4', 'chrome109', 'firefox115'] },
})
