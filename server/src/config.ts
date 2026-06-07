import 'dotenv/config';

// Central place for environment-derived config. Keeping it here means the rest
// of the code can ask `config.isAiConfigured` instead of poking at process.env.
export const config = {
  port: Number(process.env.PORT) || 8787,
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',

  anthropic: {
    apiKey: process.env.ANTHROPIC_API_KEY || '',
    // Default to the latest, most capable Claude model.
    model: process.env.ANTHROPIC_MODEL || 'claude-opus-4-8',
  },

  google: {
    clientId: process.env.GOOGLE_CLIENT_ID || '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    redirectUri:
      process.env.GOOGLE_REDIRECT_URI ||
      'http://localhost:8787/api/auth/google/callback',
  },
};

export const isAiConfigured = () => Boolean(config.anthropic.apiKey);
export const isGoogleConfigured = () =>
  Boolean(config.google.clientId && config.google.clientSecret);
