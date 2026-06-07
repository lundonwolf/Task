import { Router } from 'express';
import { config, isGoogleConfigured } from '../config.js';
import { exchangeCode, getAuthUrl } from '../services/google.js';
import { SESSION_COOKIE, clearTokens, newSessionId, setTokens } from '../store.js';

export const authRouter = Router();

// Kick off Google OAuth. Ensures the browser has a session id (cookie) we can
// tie the returned tokens to, then redirects to Google's consent screen.
authRouter.get('/google', (req, res) => {
  if (!isGoogleConfigured()) {
    return res
      .status(503)
      .send(
        'Google OAuth is not configured. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to server/.env.'
      );
  }

  let sessionId = req.cookies?.[SESSION_COOKIE];
  if (!sessionId) {
    sessionId = newSessionId();
    res.cookie(SESSION_COOKIE, sessionId, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 1000 * 60 * 60 * 24 * 30,
    });
  }

  return res.redirect(getAuthUrl(sessionId));
});

// OAuth callback. Exchanges the code for tokens, stores them against the session,
// then bounces the user back to the app.
authRouter.get('/google/callback', async (req, res) => {
  const code = req.query.code as string | undefined;
  const state = req.query.state as string | undefined;

  if (!code || !state) {
    return res.redirect(`${config.clientOrigin}/?connected=error`);
  }

  try {
    const tokens = await exchangeCode(code);
    setTokens(state, tokens);
    // Make sure the cookie matches the session the tokens were stored under.
    res.cookie(SESSION_COOKIE, state, {
      httpOnly: true,
      sameSite: 'lax',
      maxAge: 1000 * 60 * 60 * 24 * 30,
    });
    return res.redirect(`${config.clientOrigin}/?connected=google`);
  } catch (err) {
    console.error('OAuth exchange failed:', err);
    return res.redirect(`${config.clientOrigin}/?connected=error`);
  }
});

authRouter.post('/logout', (req, res) => {
  clearTokens(req.cookies?.[SESSION_COOKIE]);
  res.clearCookie(SESSION_COOKIE);
  res.json({ ok: true });
});
