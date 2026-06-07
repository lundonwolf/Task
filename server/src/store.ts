// Minimal in-memory store for Google OAuth tokens, keyed by a browser session id
// (set as an httpOnly cookie). This is deliberately simple for the foundation —
// swap for a real database (Postgres, Redis, etc.) before deploying to production,
// since in-memory tokens are lost on restart and don't scale beyond one process.
import { randomUUID } from 'node:crypto';

export interface GoogleTokens {
  access_token?: string | null;
  refresh_token?: string | null;
  expiry_date?: number | null;
  scope?: string;
  token_type?: string | null;
  email?: string;
  connectedAt?: string;
}

const tokensBySession = new Map<string, GoogleTokens>();

export const SESSION_COOKIE = 'tm_session';

export function newSessionId(): string {
  return randomUUID();
}

export function getTokens(sessionId: string | undefined): GoogleTokens | undefined {
  if (!sessionId) return undefined;
  return tokensBySession.get(sessionId);
}

export function setTokens(sessionId: string, tokens: GoogleTokens): void {
  const existing = tokensBySession.get(sessionId) ?? {};
  // Google may omit the refresh_token on subsequent consents — keep the old one.
  tokensBySession.set(sessionId, {
    ...existing,
    ...tokens,
    refresh_token: tokens.refresh_token ?? existing.refresh_token,
  });
}

export function clearTokens(sessionId: string | undefined): void {
  if (sessionId) tokensBySession.delete(sessionId);
}
