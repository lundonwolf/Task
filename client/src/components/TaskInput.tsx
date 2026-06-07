import { useState } from 'react';
import type { Priority } from '../types';
import { useTaskStore } from '../store/useTaskStore';

export function TaskInput() {
  const addTask = useTaskStore((s) => s.addTask);
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');
  const [dueDate, setDueDate] = useState('');

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;
    addTask({ title: trimmed, priority, dueDate: dueDate || null });
    setTitle('');
    setDueDate('');
    setPriority('medium');
  }

  return (
    <form className="task-input" onSubmit={submit}>
      <input
        className="task-input__title"
        type="text"
        placeholder="Add a task…"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        aria-label="Task title"
      />
      <div className="task-input__row">
        <select
          className="task-input__priority"
          value={priority}
          onChange={(e) => setPriority(e.target.value as Priority)}
          aria-label="Priority"
        >
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
        </select>
        <input
          className="task-input__date"
          type="date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          aria-label="Due date"
        />
        <button className="btn btn--primary" type="submit">
          Add
        </button>
      </div>
    </form>
  );
}
