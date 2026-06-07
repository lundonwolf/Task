import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Priority, SuggestedTask, Task } from '../types';

function uid(): string {
  return (
    Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
  );
}

function now(): string {
  return new Date().toISOString();
}

export interface NewTaskInput {
  title: string;
  notes?: string;
  priority?: Priority;
  dueDate?: string | null;
  source?: Task['source'];
  sourceRef?: string;
}

export type TaskFilter = 'all' | 'active' | 'completed';

interface TaskState {
  tasks: Task[];
  filter: TaskFilter;
  addTask: (input: NewTaskInput) => Task;
  addSuggested: (suggestion: SuggestedTask) => Task;
  updateTask: (id: string, patch: Partial<Task>) => void;
  toggleTask: (id: string) => void;
  removeTask: (id: string) => void;
  clearCompleted: () => void;
  setFilter: (filter: TaskFilter) => void;
}

export const useTaskStore = create<TaskState>()(
  persist(
    (set, get) => ({
      tasks: [],
      filter: 'all',

      addTask: (input) => {
        const task: Task = {
          id: uid(),
          title: input.title.trim(),
          notes: input.notes?.trim() || undefined,
          completed: false,
          priority: input.priority ?? 'medium',
          dueDate: input.dueDate ?? null,
          source: input.source ?? 'manual',
          sourceRef: input.sourceRef,
          createdAt: now(),
          updatedAt: now(),
        };
        set((s) => ({ tasks: [task, ...s.tasks] }));
        return task;
      },

      addSuggested: (suggestion) =>
        get().addTask({
          title: suggestion.title,
          notes: suggestion.notes,
          priority: suggestion.priority,
          dueDate: suggestion.dueDate ?? null,
          source: suggestion.source ?? 'ai',
          sourceRef: suggestion.sourceRef,
        }),

      updateTask: (id, patch) =>
        set((s) => ({
          tasks: s.tasks.map((t) =>
            t.id === id ? { ...t, ...patch, updatedAt: now() } : t
          ),
        })),

      toggleTask: (id) =>
        set((s) => ({
          tasks: s.tasks.map((t) =>
            t.id === id
              ? { ...t, completed: !t.completed, updatedAt: now() }
              : t
          ),
        })),

      removeTask: (id) =>
        set((s) => ({ tasks: s.tasks.filter((t) => t.id !== id) })),

      clearCompleted: () =>
        set((s) => ({ tasks: s.tasks.filter((t) => !t.completed) })),

      setFilter: (filter) => set({ filter }),
    }),
    {
      name: 'ai-task-manager:tasks',
      version: 1,
    }
  )
);

/** Selector helper: tasks filtered by the active filter, sorted sensibly. */
export function selectVisibleTasks(state: TaskState): Task[] {
  const { tasks, filter } = state;
  const filtered = tasks.filter((t) => {
    if (filter === 'active') return !t.completed;
    if (filter === 'completed') return t.completed;
    return true;
  });
  const priorityRank: Record<Priority, number> = { high: 0, medium: 1, low: 2 };
  return [...filtered].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    // Tasks with due dates first, soonest due first.
    if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
    if (a.dueDate) return -1;
    if (b.dueDate) return 1;
    return priorityRank[a.priority] - priorityRank[b.priority];
  });
}
