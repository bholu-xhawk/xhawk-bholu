import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from './App.jsx';

let mockAboutLoaded = false;

jest.mock('./pages/About.jsx', () => {
  mockAboutLoaded = true;
  return {
    __esModule: true,
    default: function MockAbout() {
      return <h1>About</h1>;
    },
  };
});

function renderAppAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>
  );
}

describe('App route splitting', () => {
  beforeEach(() => {
    mockAboutLoaded = false;
  });

  it('renders Home eagerly without loading the About route module', () => {
    renderAppAt('/');

    expect(screen.getByRole('heading', { name: /Home/i })).toBeInTheDocument();
    expect(mockAboutLoaded).toBe(false);
  });

  it('shows an accessible fallback before the deferred About route resolves', async () => {
    renderAppAt('/about');

    expect(screen.getByRole('status')).toHaveTextContent(/Loading About/i);
    expect(await screen.findByRole('heading', { name: /About/i })).toBeInTheDocument();
    expect(mockAboutLoaded).toBe(true);
  });
});
