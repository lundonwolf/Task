import { Router } from 'express';
import { isGoogleConfigured } from '../config.js';
import {
  calendarSuggestions,
  gmailSuggestions,
  type SuggestedTask,
} from '../services/google.js';
import { SESSION_COOKIE, getTokens } from '../store.js';

export const integrationsRouter = Router();

// Sample data returned in "demo mode" (before real Google credentials/tokens
// exist) so the integration flow is visible end-to-end during development.
const SAMPLE_GMAIL: SuggestedTask[] = [
  { title: 'Follow up: Q3 budget review', notes: 'From finance@company.com', priority: 'high' },
  { title: 'Reply: Design feedback needed', notes: 'From alex@team.com', priority: 'medium' },
];
const SAMPLE_CALENDAR: SuggestedTask[] = [
  { title: 'Prepare for: Sprint planning', priority: 'medium', dueDate: null },
  { title: 'Prepare for: 1:1 with manager', priority: 'low', dueDate: null },
];

function sessionId(req: import('express').Request): string | undefined {
  return req.cookies?.[SESSION_COOKIE];
}

integrationsRouter.get('/integrations/status', (req, res) => {
  const tokens = getTokens(sessionId(req));
  const connected = Boolean(tokens?.access_token || tokens?.refresh_token);
  const base = {
    connected,
    email: tokens?.email,
    lastSync: tokens?.connectedAt,
  };
  // Gmail and Calendar share the same Google connection in this foundation.
  res.json({ gmail: base, calendar: { ...base } });
});

integrationsRouter.get('/gmail/suggestions', async (req, res) => {
  const tokens = getTokens(sessionId(req));
  if (!isGoogleConfigured() || !tokens) {
    return res.json({ suggestions: SAMPLE_GMAIL, demo: true });
  }
  try {
    const suggestions = await gmailSuggestions(tokens);
    return res.json({ suggestions });
  } catch (err) {
    console.error('Gmail suggestions failed:', err);
    return res.status(502).json({ error: 'Could not read Gmail.', suggestions: [] });
  }
});

integrationsRouter.get('/calendar/suggestions', async (req, res) => {
  const tokens = getTokens(sessionId(req));
  if (!isGoogleConfigured() || !tokens) {
    return res.json({ suggestions: SAMPLE_CALENDAR, demo: true });
  }
  try {
    const suggestions = await calendarSuggestions(tokens);
    return res.json({ suggestions });
  } catch (err) {
    console.error('Calendar suggestions failed:', err);
    return res.status(502).json({ error: 'Could not read Calendar.', suggestions: [] });
  }
});
