import { useTaskStore, selectVisibleTasks, type TaskFilter } from '../store/useTaskStore';
import { TaskInput } from './TaskInput';
import { TaskItem } from './TaskItem';

const FILTERS: { value: TaskFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'completed', label: 'Done' },
];

export function TaskList() {
  const tasks = useTaskStore(selectVisibleTasks);
  const filter = useTaskStore((s) => s.filter);
  const setFilter = useTaskStore((s) => s.setFilter);
  const clearCompleted = useTaskStore((s) => s.clearCompleted);
  const total = useTaskStore((s) => s.tasks.length);
  const activeCount = useTaskStore((s) => s.tasks.filter((t) => !t.completed).length);

  return (
    <section className="panel">
      <TaskInput />

      <div className="task-toolbar">
        <div className="segmented">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              className={`segmented__btn ${filter === f.value ? 'is-active' : ''}`}
              onClick={() => setFilter(f.value)}
            >
              {f.label}
            </button>
          ))}
        </div>
        <span className="task-toolbar__count">
          {activeCount} active / {total} total
        </span>
      </div>

      {tasks.length === 0 ? (
        <div className="empty">
          <div className="empty__emoji">🗒️</div>
          <p>No tasks here yet.</p>
          <p className="empty__hint">
            Add one above, or ask the Assistant to pull tasks from Gmail and your calendars.
          </p>
        </div>
      ) : (
        <ul className="task-list">
          {tasks.map((task) => (
            <TaskItem key={task.id} task={task} />
          ))}
        </ul>
      )}

      {total > activeCount && (
        <button className="btn btn--ghost task-clear" onClick={clearCompleted}>
          Clear completed
        </button>
      )}
    </section>
  );
}
