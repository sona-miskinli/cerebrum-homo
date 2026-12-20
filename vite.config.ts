import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// https://vite.dev/config/ and https://vitest.dev/config/
export default defineConfig(({ command, isPreview }) => ({
  plugins: [react()],
  // GitHub Pages serves the site from https://sona-miskinli.github.io/cerebrum-homo/,
  // so the production build needs that sub-path, and so does `npm run preview`, which
  // serves that build. The dev server stays at the root.
  base: command === 'build' || isPreview ? '/cerebrum-homo/' : '/',
  test: {
    include: ['tests/**/*.test.{ts,tsx}'],
  },
}));
