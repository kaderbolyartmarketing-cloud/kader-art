import path from 'path'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Components imported by tests use the automatic JSX runtime, as Next.js does at build time.
  esbuild: { jsx: 'automatic' },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
})
