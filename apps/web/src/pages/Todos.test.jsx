import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import Todos from './Todos.jsx';

function addTodo(text) {
  fireEvent.change(screen.getByLabelText(/todo text/i), {
    target: { value: text },
  });
  fireEvent.click(screen.getByRole('button', { name: /add todo/i }));
}

describe('Todos', () => {
  it('shows an empty state before any todos are added', () => {
    render(<Todos />);

    expect(
      screen.getByText(/no todos yet\. add one above to get started\./i)
    ).toBeInTheDocument();
  });

  it('adds, completes, deletes a todo, and restores the empty state', () => {
    render(<Todos />);

    addTodo('Buy milk');

    expect(screen.queryByText(/no todos yet/i)).not.toBeInTheDocument();
    expect(screen.getByText('Buy milk')).toBeInTheDocument();

    const completedCheckbox = screen.getByRole('checkbox', {
      name: /buy milk/i,
    });
    fireEvent.click(completedCheckbox);

    expect(completedCheckbox).toBeChecked();
    expect(screen.getByText('Buy milk')).toHaveClass('line-through');

    fireEvent.click(screen.getByRole('button', { name: /delete buy milk/i }));

    expect(screen.queryByText('Buy milk')).not.toBeInTheDocument();
    expect(screen.getByText(/no todos yet/i)).toBeInTheDocument();
  });

  it('ignores whitespace-only submissions and keeps the empty state', () => {
    render(<Todos />);

    addTodo('   ');

    expect(
      screen.queryByRole('list', { name: /todo list/i })
    ).not.toBeInTheDocument();
    expect(screen.getByText(/no todos yet/i)).toBeInTheDocument();
  });
});
