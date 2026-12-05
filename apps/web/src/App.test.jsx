import React from 'react';
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';

describe('App', () => {
  it('renders the signup snapshot banner and keeps Home navigation by default', () => {
    render(
      <BrowserRouter>
        <App />
      </BrowserRouter>
    );

    expect(screen.getByRole('link', { name: 'Home' })).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'No busiest signup month—yet' })
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        /As of December 5, every month of 2026 is tied at zero signups\./i
      )
    ).toBeInTheDocument();
  });
});
