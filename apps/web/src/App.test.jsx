import React from 'react';
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';

function renderApp(path = '/') {
  window.history.pushState({}, 'Test page', path);

  return render(
    <BrowserRouter>
      <App />
    </BrowserRouter>
  );
}

describe('App', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.matchMedia = jest.fn().mockReturnValue({
      matches: false,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    });
  });

  it('renders shared navigation, the theme toggle, and Home heading by default', () => {
    renderApp();

    const navigation = screen.getByRole('navigation');

    expect(navigation).toContainElement(screen.getByRole('link', { name: /home/i }));
    expect(navigation).toContainElement(screen.getByRole('link', { name: /about/i }));
    expect(navigation).toContainElement(screen.getByRole('button', { name: /switch to dark mode/i }));
    expect(screen.getByRole('heading', { name: /home/i })).toBeInTheDocument();
  });

  it('renders the About route inside the shared shell', () => {
    renderApp('/about');

    expect(screen.getByRole('heading', { name: /about/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /switch to dark mode/i })).toBeInTheDocument();
  });
});
