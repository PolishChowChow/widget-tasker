import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // Required by the env schema; the e2e tests replace the database with in-memory SQLite.
    env: {
      NODE_ENV: 'test',
      DB_HOST: 'unused',
      DB_USER: 'unused',
      DB_PASSWORD: 'unused',
      DB_NAME: 'unused',
    },
  },
});
