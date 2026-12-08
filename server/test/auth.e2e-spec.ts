import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { createTestApp } from './create-test-app.js';

describe('Auth API (e2e)', () => {
  let app: INestApplication;
  const http = () => request(app.getHttpServer());
  const ania = {
    name: 'Ania',
    email: 'Ania@Example.com',
    password: 'kawa z mlekiem',
  };

  beforeEach(async () => {
    app = await createTestApp();
  });

  afterEach(async () => {
    await app.close();
  });

  const signUp = (body: object = ania) =>
    http().post('/api/v1/auth/password/sign-up').send(body);
  const signIn = (email: string, password: string) =>
    http().post('/api/v1/auth/password/sign-in').send({ email, password });

  it('signs up: 201 with a session token, never the password hash', async () => {
    const res = await signUp().expect(201);
    expect(res.body).toEqual({
      token: expect.stringMatching(/^wts_[\w-]{43}$/),
      user: { name: 'Ania', email: 'ania@example.com' },
      linkedProviders: [],
      hasPassword: true,
    });
    expect(JSON.stringify(res.body)).not.toMatch(/scrypt|passwordHash/);

    // Stored: an scrypt hash and only the token's SHA-256.
    const db = app.get(DataSource);
    const [user] = await db.query('SELECT passwordHash FROM users');
    expect(user.passwordHash).toMatch(/^\$scrypt\$/);
    const [session] = await db.query('SELECT tokenHash FROM sessions');
    expect(session.tokenHash).toMatch(/^[0-9a-f]{64}$/);
    expect(session.tokenHash).not.toContain(res.body.token);
  });

  it('one account per email, whatever the case', async () => {
    await signUp().expect(201);
    const res = await signUp({ ...ania, email: ' ANIA@example.com ' }).expect(
      409,
    );
    expect(res.body.message).toBe('Konto z tym adresem e-mail już istnieje');
  });

  it('checks the password rules at sign-up', async () => {
    const res = await signUp({ email: 'a@b.pl', password: 'krótkie' }).expect(
      400,
    );
    expect(res.body.message.join(' ')).toContain('co najmniej 8');
  });

  it('signs in; a wrong password and an unknown email get the same answer', async () => {
    await signUp().expect(201);

    const ok = await signIn('ania@EXAMPLE.com', ania.password).expect(200);
    expect(ok.body).toMatchObject({
      user: { email: 'ania@example.com' },
      hasPassword: true,
    });

    const wrong = await signIn(ania.email, 'kawa bez mleka').expect(401);
    const unknown = await signIn('nikt@example.com', ania.password).expect(401);
    expect(unknown.body).toEqual(wrong.body);
    expect(wrong.body.message).toBe('Nieprawidłowy e-mail lub hasło');
  });

  it('the token opens /auth/me; after sign-out it stops working', async () => {
    const { token } = (await signUp().expect(201)).body;
    const other = (await signIn(ania.email, ania.password).expect(200)).body
      .token;
    const auth = (t: string) => ({ Authorization: `Bearer ${t}` });

    await http().get('/api/v1/auth/me').expect(401);
    await http().get('/api/v1/auth/me').set(auth('wts_made-up')).expect(401);
    const me = await http().get('/api/v1/auth/me').set(auth(token)).expect(200);
    expect(me.body).toEqual({
      user: { name: 'Ania', email: 'ania@example.com' },
      linkedProviders: [],
      hasPassword: true,
    });

    await http().post('/api/v1/auth/sign-out').set(auth(token)).expect(204);
    await http().get('/api/v1/auth/me').set(auth(token)).expect(401);
    // Signing out one device leaves the others signed in.
    await http().get('/api/v1/auth/me').set(auth(other)).expect(200);
  });

  it('limits sign-in attempts per account: 429 after 10 in 15 minutes', async () => {
    await signUp().expect(201);
    for (let i = 0; i < 10; i++)
      await signIn(ania.email, `zgadywanie ${i}`).expect(401);
    const res = await signIn(ania.email, ania.password).expect(429);
    expect(res.body.message).toBe(
      'Za dużo prób. Spróbuj ponownie za kilka minut.',
    );
    // Another account is not affected.
    await signIn('ktos@example.com', 'cokolwiek').expect(401);
  });

  it('health checks and tasks stay public', async () => {
    await http().get('/api/health').expect(200);
    await http().get('/api/v1/tasks').expect(200);
  });
});
