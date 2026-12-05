import { validateEnv } from './env.schema.js';

const base = { DB_HOST: 'db', DB_USER: 'u', DB_PASSWORD: 'p', DB_NAME: 'n' };

describe('validateEnv', () => {
  it('applies defaults', () => {
    const env = validateEnv(base);
    expect(env).toMatchObject({
      NODE_ENV: 'development',
      PORT: 8685,
      DB_PORT: 3306,
      DB_SYNCHRONIZE: false,
      CORS_ORIGINS: ['http://localhost:8686', 'mobile://'],
    });
  });

  it('coerces numbers, booleans and the CORS list', () => {
    const env = validateEnv({
      ...base,
      PORT: '8000',
      DB_PORT: '3307',
      DB_SYNCHRONIZE: 'true',
      CORS_ORIGINS: ' https://tasker.example.com , mobile:// ,',
    });
    expect(env.PORT).toBe(8000);
    expect(env.DB_PORT).toBe(3307);
    expect(env.DB_SYNCHRONIZE).toBe(true);
    expect(env.CORS_ORIGINS).toEqual([
      'https://tasker.example.com',
      'mobile://',
    ]);
  });

  it('names every missing variable', () => {
    expect(() => validateEnv({})).toThrow(
      /DB_HOST[\s\S]*DB_USER[\s\S]*DB_PASSWORD[\s\S]*DB_NAME/,
    );
  });

  it('rejects invalid values', () => {
    expect(() => validateEnv({ ...base, PORT: 'abc' })).toThrow(/PORT/);
    expect(() => validateEnv({ ...base, DB_SYNCHRONIZE: 'maybe' })).toThrow(
      /DB_SYNCHRONIZE/,
    );
  });

  it('refuses DB_SYNCHRONIZE=true in production', () => {
    expect(() =>
      validateEnv({ ...base, NODE_ENV: 'production', DB_SYNCHRONIZE: 'true' }),
    ).toThrow(/DB_SYNCHRONIZE: must be false in production/);
    expect(
      validateEnv({ ...base, NODE_ENV: 'production' }).DB_SYNCHRONIZE,
    ).toBe(false);
  });
});
