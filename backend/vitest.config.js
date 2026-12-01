import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/test/*.test.js'],
    exclude: ['node_modules', 'dist'],
    environment: 'node',
    setupFiles: ['./src/test/setup.js'],
    testTimeout: 30000,
    hookTimeout: 10000,
  },
});
