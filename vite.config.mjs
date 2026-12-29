import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/coffee-maps/',
  plugins: [react()],
  build: {
    outDir: 'build',
    target: 'baseline-widely-available',
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/testSetup.js'],
  },
});
