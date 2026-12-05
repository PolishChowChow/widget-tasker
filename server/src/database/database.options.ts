import type { DataSourceOptions } from 'typeorm';
import type { Env } from '../config/env.schema.js';

type DatabaseEnv = Pick<
  Env,
  | 'DB_HOST'
  | 'DB_PORT'
  | 'DB_USER'
  | 'DB_PASSWORD'
  | 'DB_NAME'
  | 'DB_SYNCHRONIZE'
>;

/**
 * One source of truth for the connection, used by the Nest app (DatabaseModule)
 * and by the TypeORM CLI (data-source.ts), so migrations see the same schema.
 */
export function databaseOptions(env: DatabaseEnv): DataSourceOptions {
  return {
    type: 'mysql',
    host: env.DB_HOST,
    port: env.DB_PORT,
    username: env.DB_USER,
    password: env.DB_PASSWORD,
    database: env.DB_NAME,
    timezone: 'Z',
    charset: 'utf8mb4_unicode_ci',
    synchronize: env.DB_SYNCHRONIZE,
    entities: [`${import.meta.dirname}/../**/*.entity.js`],
    migrations: [`${import.meta.dirname}/migrations/*.js`],
    migrationsRun: true,
  };
}
