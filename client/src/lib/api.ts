// Thin client for talking to the backend. All requests go through /api,
// which Vite proxies to the Express server in dev and which the native
// app / production deploy points at the real backend host.
import type { ChatMessage, IntegrationStatus, SuggestedTask, Task } from '../types';

const BASE = import.meta.env.VITE_API_BASE_URL || '';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}/api${path}`, {
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    ...init,
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`API ${res.status}: ${body || res.statusText}`);
  }
  return res.json() as Promise<T>;
}

export interface ChatResponse {
  reply: string;
  /** Tasks the assistant suggests creating based on the conversation. */
  suggestedTasks: SuggestedTask[];
}

export const api = {
  health: () => request<{ ok: boolean; aiConfigured: boolean }>('/health'),

  // --- AI ---
  chat: (messages: Pick<ChatMessage, 'role' | 'content'>[], tasks: Task[]) =>
    request<ChatResponse>('/ai/chat', {
      method: 'POST',
      body: JSON.stringify({ messages, tasks }),
    }),

  // --- Integrations (status + connect URLs) ---
  integrationStatus: () =>
    request<{ gmail: IntegrationStatus; calendar: IntegrationStatus }>('/integrations/status'),

  // Returns the Google OAuth consent URL to redirect the user to.
  connectGoogleUrl: () => `${BASE}/api/auth/google`,

  // --- Gmail / Calendar suggested tasks (mock until OAuth is wired) ---
  gmailSuggestions: () => request<{ suggestions: SuggestedTask[] }>('/gmail/suggestions'),
  calendarSuggestions: () => request<{ suggestions: SuggestedTask[] }>('/calendar/suggestions'),
};
