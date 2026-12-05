// Entry point for the TypeORM CLI (migrations). Not imported by the app.
// Run from the compiled output: `npm run db:migrate`, `npm run db:migration:generate`.
import { existsSync } from 'node:fs';
import { DataSource } from 'typeorm';
import { validateEnv } from '../config/env.schema.js';
import { databaseOptions } from './database.options.js';

if (existsSync('.env')) process.loadEnvFile('.env');

export default new DataSource({
  ...databaseOptions(validateEnv(process.env)),
  migrationsRun: false,
});
