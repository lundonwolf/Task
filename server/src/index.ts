import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { config, isAiConfigured, isGoogleConfigured } from './config.js';
import { authRouter } from './routes/auth.js';
import { aiRouter } from './routes/ai.js';
import { integrationsRouter } from './routes/integrations.js';

const app = express();

app.use(
  cors({
    origin: config.clientOrigin,
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

// Health / capability probe — lets the client know what's wired up.
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    aiConfigured: isAiConfigured(),
    googleConfigured: isGoogleConfigured(),
  });
});

app.use('/api/auth', authRouter);
app.use('/api/ai', aiRouter);
app.use('/api', integrationsRouter);

app.listen(config.port, () => {
  console.log(`\n  AI Task Manager API running on http://localhost:${config.port}`);
  console.log(`  AI configured:     ${isAiConfigured() ? 'yes' : 'no (set ANTHROPIC_API_KEY)'}`);
  console.log(
    `  Google configured: ${isGoogleConfigured() ? 'yes' : 'no (set GOOGLE_CLIENT_ID/SECRET)'}\n`
  );
});
