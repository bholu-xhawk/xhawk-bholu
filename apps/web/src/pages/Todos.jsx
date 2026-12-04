import React, { useState } from 'react';

export default function Todos() {
  const [todoText, setTodoText] = useState('');
  const [todos, setTodos] = useState([]);
  const [nextId, setNextId] = useState(1);

  function handleSubmit(event) {
    event.preventDefault();

    const text = todoText.trim();

    if (!text) {
      return;
    }

    setTodos((currentTodos) => [
      ...currentTodos,
      { id: nextId, text, completed: false },
    ]);
    setNextId((currentId) => currentId + 1);
    setTodoText('');
  }

  function toggleTodo(id) {
    setTodos((currentTodos) =>
      currentTodos.map((todo) =>
        todo.id === id ? { ...todo, completed: !todo.completed } : todo
      )
    );
  }

  function deleteTodo(id) {
    setTodos((currentTodos) => currentTodos.filter((todo) => todo.id !== id));
  }

  return (
    <section className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Todos</h1>
        <p className="mt-2 text-gray-600">
          Keep a short-lived list of tasks for this browser session.
        </p>
      </div>

      <form className="flex gap-3" onSubmit={handleSubmit}>
        <label className="sr-only" htmlFor="todo-text">
          Todo text
        </label>
        <input
          className="min-w-0 flex-1 rounded border border-gray-300 px-3 py-2"
          id="todo-text"
          onChange={(event) => setTodoText(event.target.value)}
          placeholder="Add a todo"
          type="text"
          value={todoText}
        />
        <button
          className="rounded bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700"
          type="submit"
        >
          Add todo
        </button>
      </form>

      {todos.length === 0 ? (
        <p className="rounded border border-dashed border-gray-300 bg-white p-4 text-gray-600">
          No todos yet. Add one above to get started.
        </p>
      ) : (
        <ul className="space-y-3" aria-label="Todo list">
          {todos.map((todo) => (
            <li
              className="flex items-center justify-between gap-4 rounded border border-gray-200 bg-white p-4 shadow-sm"
              key={todo.id}
            >
              <label className="flex min-w-0 items-center gap-3">
                <input
                  checked={todo.completed}
                  onChange={() => toggleTodo(todo.id)}
                  type="checkbox"
                />
                <span
                  className={
                    todo.completed
                      ? 'truncate text-gray-500 line-through'
                      : 'truncate text-gray-900'
                  }
                >
                  {todo.text}
                </span>
              </label>
              <button
                className="rounded border border-red-300 px-3 py-1 text-sm font-semibold text-red-700 hover:bg-red-50"
                onClick={() => deleteTodo(todo.id)}
                type="button"
              >
                Delete {todo.text}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
