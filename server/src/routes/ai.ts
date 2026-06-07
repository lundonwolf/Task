import { Router } from 'express';
import { isAiConfigured } from '../config.js';
import { chat, type ChatTurn, type TaskSummary } from '../services/anthropic.js';

export const aiRouter = Router();

aiRouter.post('/chat', async (req, res) => {
  if (!isAiConfigured()) {
    return res.status(503).json({
      error:
        'AI is not configured. Add ANTHROPIC_API_KEY to server/.env to enable the assistant.',
    });
  }

  const messages = (req.body?.messages ?? []) as ChatTurn[];
  const rawTasks = (req.body?.tasks ?? []) as Array<Record<string, unknown>>;

  if (!Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'messages is required' });
  }

  // Trim the task payload to just what the model needs.
  const tasks: TaskSummary[] = rawTasks.slice(0, 100).map((t) => ({
    title: String(t.title ?? ''),
    completed: Boolean(t.completed),
    priority: String(t.priority ?? 'medium'),
    dueDate: (t.dueDate as string | null) ?? null,
  }));

  try {
    const result = await chat(messages, tasks);
    return res.json(result);
  } catch (err) {
    console.error('AI chat failed:', err);
    return res.status(502).json({ error: 'The assistant failed to respond. Please try again.' });
  }
});
