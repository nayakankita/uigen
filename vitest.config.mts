import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tsconfigPaths from 'vite-tsconfig-paths'

const sharedPlugins = [tsconfigPaths(), react()]

export default defineConfig({
  test: {
    projects: [
      {
        // All src tests run in jsdom, except auth which needs Node globals
        plugins: sharedPlugins,
        test: {
          name: 'jsdom',
          environment: 'jsdom',
          include: ['src/**/*.test.{ts,tsx}'],
          exclude: ['src/lib/__tests__/auth.test.ts', 'node_modules/**'],
        },
      },
      {
        // auth.ts uses jose (webapi build) which requires real Node globals
        plugins: sharedPlugins,
        test: {
          name: 'node',
          environment: 'node',
          include: ['src/lib/__tests__/auth.test.ts'],
          exclude: ['node_modules/**'],
        },
      },
    ],
  },
})