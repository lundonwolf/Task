# AI Task Manager

An AI-powered task manager that connects to **Gmail** and **Google Calendar** to help you turn messages and events into organized tasks. Built as an installable **PWA** with a clear path to a native **Android** app via Capacitor.

> Status: **working foundation**. The full task UI, local persistence, PWA install, and the AI assistant + integration flows are in place. Gmail/Calendar use sample data until you add Google OAuth credentials.

## Architecture

```
ai-task-manager/
├── client/        React + Vite PWA (installable; wraps to Android via Capacitor)
│   ├── src/
│   │   ├── components/   Tasks, AI Assistant, Integrations UI
│   │   ├── store/        Zustand task store (persisted to localStorage)
│   │   └── lib/          API client (talks to the backend via /api)
│   └── capacitor.config.ts
└── server/        Express + TypeScript backend
    └── src/
        ├── services/anthropic.ts   Claude assistant (structured suggestions)
        ├── services/google.ts      Gmail + Calendar (read-only OAuth)
        └── routes/                 /api/ai, /api/auth, /api integrations
```

**Why this split:** Gmail/Calendar access and the AI both require secrets (OAuth tokens, API keys) that must never live in a browser or phone. The backend holds them and exposes a narrow `/api` surface to the client.

## Quick start

```bash
# 1. Install all workspaces
npm install

# 2. Configure the backend (optional for first run — works in demo mode without keys)
cp server/.env.example server/.env
#   then fill in ANTHROPIC_API_KEY and Google OAuth creds as desired

# 3. Run client + server together
npm run dev
```

- Client: http://localhost:5173
- API: http://localhost:8787

The Vite dev server proxies `/api` to the backend, so the client needs no extra config.

### What works without any keys

- Add / complete / prioritize / schedule / delete tasks (persisted locally)
- Install as a PWA
- Integrations screen with **sample** Gmail/Calendar tasks ("demo mode")

### What each key unlocks

| Variable | Unlocks |
|---|---|
| `ANTHROPIC_API_KEY` | The AI assistant (chat + suggested tasks). Uses `claude-opus-4-8` by default. |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | Real Gmail + Calendar → task suggestions via OAuth. |

Create Google OAuth credentials in the [Google Cloud Console](https://console.cloud.google.com/apis/credentials) with the redirect URI `http://localhost:8787/api/auth/google/callback`, and enable the **Gmail API** and **Google Calendar API**.

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Run client + server in watch mode |
| `npm run build` | Type-check and build both |
| `npm run dev:client` / `npm run dev:server` | Run one side only |

## Path to Android

The client is configured for [Capacitor](https://capacitorjs.com/). Once you're ready for a native build:

```bash
npm run build -w client
npm run cap:add:android -w client   # creates client/android/
npm run cap:sync -w client
npx --prefix client cap open android
```

The same React codebase then ships as a native Android app. (Point the app at your deployed backend by setting `VITE_API_BASE_URL` at build time.)

## Roadmap / next steps

- Persist Google tokens in a real database (currently in-memory per session)
- Two-way sync (create calendar events / send email follow-ups) with write scopes
- Background sync + push notifications
- Multi-account and shared task lists
- Sign-in / user accounts
