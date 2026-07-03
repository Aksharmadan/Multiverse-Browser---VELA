import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['tests/e2e/**/*.e2e.ts'],
    // The Electron app boots once per file; tests share it sequentially.
    fileParallelism: false,
    testTimeout: 60000,
    hookTimeout: 60000
  }
})
