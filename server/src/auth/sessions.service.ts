import { createHash, randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { LessThan, Repository } from 'typeorm';
import { Session } from './session.entity.js';

/** A session lives this long after the last use: a phone in daily use stays signed in. */
export const SESSION_TTL_MS = 60 * 24 * 60 * 60 * 1000;
/** lastUsedAt / expiresAt are written at most this often, not on every request. */
const TOUCH_EVERY_MS = 60 * 60 * 1000;
const TOKEN_PREFIX = 'wts_';

const hashToken = (token: string) =>
  createHash('sha256').update(token).digest('hex');

/**
 * Opaque bearer tokens for the app's sessions: 256 random bits, prefixed so secret scanners
 * can recognise a leaked one. The database keeps only the SHA-256, looked up by its unique index.
 */
@Injectable()
export class SessionsService {
  constructor(
    @InjectRepository(Session) private readonly sessions: Repository<Session>,
  ) {}

  /** Starts a session for the user and returns the token: the only time it exists in plain text. */
  async create(userId: string, now = new Date()): Promise<string> {
    const token = TOKEN_PREFIX + randomBytes(32).toString('base64url');
    await this.sessions.insert({
      userId,
      tokenHash: hashToken(token),
      expiresAt: new Date(now.getTime() + SESSION_TTL_MS),
      lastUsedAt: now,
    });
    return token;
  }

  /** The live session for a token, or null (unknown, expired). Slides the expiry while in use. */
  async find(token: string, now = new Date()): Promise<Session | null> {
    if (!token.startsWith(TOKEN_PREFIX)) return null;
    const session = await this.sessions.findOneBy({
      tokenHash: hashToken(token),
    });
    if (!session) return null;
    if (session.expiresAt <= now) {
      await this.sessions.delete({ id: session.id });
      return null;
    }
    if (now.getTime() - session.lastUsedAt.getTime() > TOUCH_EVERY_MS) {
      const changes = {
        lastUsedAt: now,
        expiresAt: new Date(now.getTime() + SESSION_TTL_MS),
        updatedAt: now,
      };
      await this.sessions.update({ id: session.id }, changes);
      Object.assign(session, changes);
    }
    return session;
  }

  async revoke(id: string): Promise<void> {
    await this.sessions.delete({ id });
  }

  /** Drops expired rows; sessions are also removed lazily when an expired token is used. */
  async purgeExpired(now = new Date()): Promise<number> {
    return (
      (await this.sessions.delete({ expiresAt: LessThan(now) })).affected ?? 0
    );
  }
}
