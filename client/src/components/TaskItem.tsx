import type { Task } from '../types';
import { useTaskStore } from '../store/useTaskStore';

const SOURCE_LABEL: Record<Task['source'], string> = {
  manual: '✍️ Manual',
  gmail: '📧 Gmail',
  calendar: '📅 Calendar',
  ai: '🤖 AI',
};

function formatDue(dueDate: string | null): { label: string; overdue: boolean } | null {
  if (!dueDate) return null;
  const due = new Date(dueDate + 'T00:00:00');
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.round((due.getTime() - today.getTime()) / 86_400_000);
  const overdue = diffDays < 0;
  let label: string;
  if (diffDays === 0) label = 'Today';
  else if (diffDays === 1) label = 'Tomorrow';
  else if (diffDays === -1) label = 'Yesterday';
  else if (diffDays < 0) label = `${Math.abs(diffDays)}d overdue`;
  else label = due.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  return { label, overdue };
}

export function TaskItem({ task }: { task: Task }) {
  const toggleTask = useTaskStore((s) => s.toggleTask);
  const removeTask = useTaskStore((s) => s.removeTask);
  const due = formatDue(task.dueDate);

  return (
    <li className={`task ${task.completed ? 'task--done' : ''}`}>
      <button
        className={`task__check ${task.completed ? 'task__check--on' : ''}`}
        onClick={() => toggleTask(task.id)}
        aria-label={task.completed ? 'Mark incomplete' : 'Mark complete'}
      >
        {task.completed ? '✓' : ''}
      </button>

      <div className="task__body">
        <div className="task__title">{task.title}</div>
        {task.notes && <div className="task__notes">{task.notes}</div>}
        <div className="task__meta">
          <span className={`badge badge--${task.priority}`}>{task.priority}</span>
          {due && (
            <span className={`badge badge--due ${due.overdue ? 'badge--overdue' : ''}`}>
              {due.label}
            </span>
          )}
          {task.source !== 'manual' && (
            <span className="badge badge--source">{SOURCE_LABEL[task.source]}</span>
          )}
        </div>
      </div>

      <button
        className="task__delete"
        onClick={() => removeTask(task.id)}
        aria-label="Delete task"
      >
        ✕
      </button>
    </li>
  );
}
