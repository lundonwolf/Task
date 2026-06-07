// Shared domain types for the task manager.

export type Priority = 'low' | 'medium' | 'high';

export interface Task {
  id: string;
  title: string;
  notes?: string;
  completed: boolean;
  priority: Priority;
  /** ISO date string (yyyy-mm-dd) or null when no due date. */
  dueDate: string | null;
  /** Where this task originated, so we can show provenance in the UI. */
  source: 'manual' | 'gmail' | 'calendar' | 'ai';
  /** Optional link back to the source item (email id, event id, etc.). */
  sourceRef?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
}

/** A suggested task the AI proposes; the user accepts or dismisses it. */
export interface SuggestedTask {
  title: string;
  notes?: string;
  priority?: Priority;
  dueDate?: string | null;
  source?: Task['source'];
  sourceRef?: string;
}

export interface IntegrationStatus {
  connected: boolean;
  email?: string;
  /** ISO timestamp of the last successful sync, if any. */
  lastSync?: string;
}
