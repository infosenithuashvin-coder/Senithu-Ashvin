import crypto from 'crypto';
import type { Request, Response, NextFunction } from 'express';
import { suiteDb } from './db.ts';

// Read from environment if configured, otherwise generate a cryptographically random ephemeral secret per runtime
const SESSION_SECRET = process.env.SUITE_SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

export interface SuiteAuthUser {
  id: string;
  email: string | null;
  displayName: string;
  isGuest: boolean;
  createdAt: string;
}

export interface SuiteAuthenticatedRequest extends Request {
  suiteUser?: SuiteAuthUser;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (derivedBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derivedBuf, expectedBuf);
}

export function createSuiteToken(userId: string): string {
  const payload = {
    uid: userId,
    exp: Date.now() + TOKEN_TTL_MS,
    jti: crypto.randomBytes(8).toString('hex'),
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${sig}`;
}

export function verifySuiteToken(token: string): { uid: string } | null {
  try {
    const [encodedPayload, sig] = token.split('.');
    if (!encodedPayload || !sig) return null;
    const expectedSig = crypto
      .createHmac('sha256', SESSION_SECRET)
      .update(encodedPayload)
      .digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return null;
    }
    const payload = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
    if (!payload?.uid || typeof payload.exp !== 'number' || payload.exp < Date.now()) {
      return null;
    }
    return { uid: String(payload.uid) };
  } catch {
    return null;
  }
}

export function getUserById(userId: string): SuiteAuthUser | null {
  const row = suiteDb
    .prepare(
      `SELECT id, email, display_name, is_guest, created_at
       FROM suite_users
       WHERE id = ?`
    )
    .get(userId) as
    | {
        id: string;
        email: string | null;
        display_name: string;
        is_guest: number;
        created_at: string;
      }
    | undefined;

  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    isGuest: Boolean(row.is_guest),
    createdAt: row.created_at,
  };
}

export function requireSuiteAuth(
  req: SuiteAuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Sign in or start Guest access.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const decoded = verifySuiteToken(token);
  if (!decoded) {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }

  const user = getUserById(decoded.uid);
  if (!user) {
    res.status(401).json({ error: 'Account not found.' });
    return;
  }

  req.suiteUser = user;
  next();
}
