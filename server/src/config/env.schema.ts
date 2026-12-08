import { z } from 'zod';

const csv = z.string().transform((value) =>
  value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean),
);

/**
 * Every environment variable the API reads. Validated once at startup:
 * a missing or invalid value stops the app with a message naming it.
 */
export const envSchema = z
  .object({
    NODE_ENV: z
      .enum(['development', 'production', 'test'])
      .default('development'),
    PORT: z.coerce.number().int().positive().default(8685),
    CORS_ORIGINS: csv.default(['http://localhost:8686', 'mobile://']),
    // Which proxies may set X-Forwarded-For (Express "trust proxy"): the client address the
    // sign-in limits count by. Default: localhost and private networks (a proxy in Docker or on the LAN).
    TRUST_PROXY: z.string().default('loopback, uniquelocal'),

    DB_HOST: z.string().min(1),
    DB_PORT: z.coerce.number().int().positive().default(3306),
    DB_USER: z.string().min(1),
    DB_PASSWORD: z.string().min(1),
    DB_NAME: z.string().min(1),
    DB_SYNCHRONIZE: z.stringbool().default(false),
  })
  .refine((env) => !(env.NODE_ENV === 'production' && env.DB_SYNCHRONIZE), {
    path: ['DB_SYNCHRONIZE'],
    message:
      'must be false in production (schema changes go through migrations)',
  });

export type Env = z.infer<typeof envSchema>;

export function validateEnv(raw: Record<string, unknown>): Env {
  const result = envSchema.safeParse(raw);
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${problems}`);
  }
  return result.data;
}
