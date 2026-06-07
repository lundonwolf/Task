import Anthropic from '@anthropic-ai/sdk';
import { config } from '../config.js';

const client = new Anthropic({ apiKey: config.anthropic.apiKey });

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface TaskSummary {
  title: string;
  completed: boolean;
  priority: string;
  dueDate: string | null;
}

export interface AssistantResult {
  reply: string;
  suggestedTasks: {
    title: string;
    notes?: string;
    priority?: 'low' | 'medium' | 'high';
    dueDate?: string | null;
  }[];
}

// JSON schema that constrains the model's response, so the client always gets
// a parseable { reply, suggestedTasks } shape (structured outputs).
const RESPONSE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    reply: {
      type: 'string',
      description: 'Conversational reply shown to the user.',
    },
    suggestedTasks: {
      type: 'array',
      description:
        'Concrete tasks to propose. Empty unless the conversation clearly implies new to-dos.',
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          title: { type: 'string' },
          notes: { type: 'string' },
          priority: { type: 'string', enum: ['low', 'medium', 'high'] },
          dueDate: {
            anyOf: [
              { type: 'string', description: 'yyyy-mm-dd' },
              { type: 'null' },
            ],
          },
        },
        required: ['title'],
      },
    },
  },
  required: ['reply', 'suggestedTasks'],
} as const;

function systemPrompt(tasks: TaskSummary[], today: string): string {
  const taskLines =
    tasks.length === 0
      ? '(none yet)'
      : tasks
          .map(
            (t) =>
              `- [${t.completed ? 'x' : ' '}] ${t.title} (priority: ${t.priority}, due: ${
                t.dueDate ?? 'none'
              })`
          )
          .join('\n');

  return [
    "You are the assistant inside an AI-powered task manager. You help the user plan, prioritize, and break down their work.",
    `Today's date is ${today}.`,
    'Be concise and practical. When the conversation implies concrete new to-dos, propose them in suggestedTasks; otherwise return an empty array. Do not duplicate tasks the user already has.',
    'Use due dates (yyyy-mm-dd) only when the user gives or clearly implies a deadline.',
    '',
    "The user's current tasks:",
    taskLines,
  ].join('\n');
}

export async function chat(
  messages: ChatTurn[],
  tasks: TaskSummary[]
): Promise<AssistantResult> {
  const today = new Date().toISOString().slice(0, 10);

  // Cast to a loose type so `output_config` (structured outputs + effort) compiles
  // regardless of the installed SDK version's typings.
  const params = {
    model: config.anthropic.model,
    max_tokens: 2048,
    system: systemPrompt(tasks, today),
    messages: messages.map((m) => ({ role: m.role, content: m.content })),
    // Constrain the output to our schema so parsing never fails.
    output_config: {
      effort: 'medium',
      format: { type: 'json_schema', schema: RESPONSE_SCHEMA },
    },
  } as unknown as Anthropic.Messages.MessageCreateParamsNonStreaming;

  const response = await client.messages.create(params);

  const text = response.content
    .filter((b): b is Anthropic.TextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('');

  try {
    const parsed = JSON.parse(text) as AssistantResult;
    return {
      reply: parsed.reply ?? '',
      suggestedTasks: Array.isArray(parsed.suggestedTasks) ? parsed.suggestedTasks : [],
    };
  } catch {
    // Fallback if the model returned plain text for any reason.
    return { reply: text || 'Sorry, I had trouble responding.', suggestedTasks: [] };
  }
}
