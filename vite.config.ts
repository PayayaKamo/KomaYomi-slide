import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
export default defineConfig({
  base: './',
  plugins: [react()],
  test: { include: ['tests/**/*.test.ts'] },
  build: { target: ['es2022', 'safari16.4', 'chrome109', 'firefox115'] },
})
