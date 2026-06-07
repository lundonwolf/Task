import { google } from 'googleapis';
import { config, isGoogleConfigured } from '../config.js';
import type { GoogleTokens } from '../store.js';

// Scopes: read-only access to Gmail and Calendar, plus the user's email address
// so we can show which account is connected. Read-only is the least privilege
// needed to surface tasks; widen only if/when the app needs to send or modify.
export const GOOGLE_SCOPES = [
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/calendar.readonly',
  'https://www.googleapis.com/auth/userinfo.email',
  'openid',
];

export function makeOAuthClient() {
  return new google.auth.OAuth2(
    config.google.clientId,
    config.google.clientSecret,
    config.google.redirectUri
  );
}

/** Build the consent URL. `state` ties the callback back to a browser session. */
export function getAuthUrl(state: string): string {
  const client = makeOAuthClient();
  return client.generateAuthUrl({
    access_type: 'offline', // request a refresh token
    prompt: 'consent',
    scope: GOOGLE_SCOPES,
    state,
  });
}

export async function exchangeCode(code: string): Promise<GoogleTokens> {
  const client = makeOAuthClient();
  const { tokens } = await client.getToken(code);

  // Fetch the connected account's email for display.
  client.setCredentials(tokens);
  let email: string | undefined;
  try {
    const oauth2 = google.oauth2({ version: 'v2', auth: client });
    const me = await oauth2.userinfo.get();
    email = me.data.email ?? undefined;
  } catch {
    // Non-fatal — we just won't show the email.
  }

  return { ...tokens, email, connectedAt: new Date().toISOString() };
}

function authedClient(tokens: GoogleTokens) {
  const client = makeOAuthClient();
  client.setCredentials(tokens);
  return client;
}

export interface SuggestedTask {
  title: string;
  notes?: string;
  priority?: 'low' | 'medium' | 'high';
  dueDate?: string | null;
  sourceRef?: string;
}

/** Pull recent unread/important emails and shape them into candidate tasks. */
export async function gmailSuggestions(tokens: GoogleTokens): Promise<SuggestedTask[]> {
  const auth = authedClient(tokens);
  const gmail = google.gmail({ version: 'v1', auth });

  const list = await gmail.users.messages.list({
    userId: 'me',
    q: 'is:unread (is:important OR label:inbox) newer_than:14d',
    maxResults: 8,
  });

  const ids = (list.data.messages ?? []).map((m) => m.id!).filter(Boolean);
  const suggestions: SuggestedTask[] = [];

  for (const id of ids) {
    const msg = await gmail.users.messages.get({
      userId: 'me',
      id,
      format: 'metadata',
      metadataHeaders: ['Subject', 'From'],
    });
    const headers = msg.data.payload?.headers ?? [];
    const subject = headers.find((h) => h.name === 'Subject')?.value ?? '(no subject)';
    const from = headers.find((h) => h.name === 'From')?.value ?? '';
    suggestions.push({
      title: `Follow up: ${subject}`,
      notes: from ? `From ${from}` : undefined,
      priority: 'medium',
      sourceRef: id,
    });
  }

  return suggestions;
}

/** Pull upcoming calendar events and shape them into candidate tasks. */
export async function calendarSuggestions(tokens: GoogleTokens): Promise<SuggestedTask[]> {
  const auth = authedClient(tokens);
  const calendar = google.calendar({ version: 'v3', auth });

  const now = new Date();
  const inTwoWeeks = new Date(now.getTime() + 14 * 86_400_000);

  const events = await calendar.events.list({
    calendarId: 'primary',
    timeMin: now.toISOString(),
    timeMax: inTwoWeeks.toISOString(),
    singleEvents: true,
    orderBy: 'startTime',
    maxResults: 10,
  });

  return (events.data.items ?? [])
    .filter((e) => e.summary)
    .map((e) => {
      const start = e.start?.dateTime ?? e.start?.date ?? null;
      const dueDate = start ? start.slice(0, 10) : null;
      return {
        title: `Prepare for: ${e.summary}`,
        notes: e.location ? `Location: ${e.location}` : undefined,
        priority: 'medium' as const,
        dueDate,
        sourceRef: e.id ?? undefined,
      };
    });
}

export { isGoogleConfigured };
