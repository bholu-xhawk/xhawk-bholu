import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import ThemeToggle from './ThemeToggle.jsx';
import { THEME_STORAGE_KEY } from '../theme.js';

function setupMatchMedia(initialMatches = false) {
  let matches = initialMatches;
  const listeners = new Set();
  const legacyListeners = new Set();
  const mediaQueryList = {
    media: '(prefers-color-scheme: dark)',
    get matches() {
      return matches;
    },
    addEventListener: jest.fn((event, listener) => {
      if (event === 'change') {
        listeners.add(listener);
      }
    }),
    removeEventListener: jest.fn((event, listener) => {
      if (event === 'change') {
        listeners.delete(listener);
      }
    }),
    addListener: jest.fn((listener) => {
      legacyListeners.add(listener);
    }),
    removeListener: jest.fn((listener) => {
      legacyListeners.delete(listener);
    }),
    dispatch(nextMatches) {
      matches = nextMatches;
      const event = { matches: nextMatches, media: this.media };
      listeners.forEach((listener) => listener(event));
      legacyListeners.forEach((listener) => listener(event));
    },
  };

  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: jest.fn(() => mediaQueryList),
  });

  return mediaQueryList;
}

function expectDarkRoot() {
  expect(document.documentElement).toHaveClass('dark');
  expect(document.documentElement).toHaveStyle({ colorScheme: 'dark' });
}

function expectLightRoot() {
  expect(document.documentElement).not.toHaveClass('dark');
  expect(document.documentElement).toHaveStyle({ colorScheme: 'light' });
}

describe('ThemeToggle', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    window.localStorage.clear();
    document.documentElement.className = '';
    document.documentElement.removeAttribute('style');
    setupMatchMedia(false);
  });

  it('uses a stored explicit dark choice before the system preference', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'dark');
    setupMatchMedia(false);

    render(<ThemeToggle />);

    expectDarkRoot();
    expect(
      screen.getByRole('button', { name: /switch to light mode/i })
    ).toHaveAttribute('aria-pressed', 'true');
  });

  it('uses a stored explicit light choice before a dark system preference', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'light');
    setupMatchMedia(true);

    render(<ThemeToggle />);

    expectLightRoot();
    expect(
      screen.getByRole('button', { name: /switch to dark mode/i })
    ).toHaveAttribute('aria-pressed', 'false');
  });

  it('defaults to dark when the system prefers dark and no choice is stored', () => {
    setupMatchMedia(true);

    render(<ThemeToggle />);

    expectDarkRoot();
    expect(screen.getByText(/dark mode/i)).toBeInTheDocument();
  });

  it('defaults to light when the system prefers light and no choice is stored', () => {
    setupMatchMedia(false);

    render(<ThemeToggle />);

    expectLightRoot();
    expect(screen.getByText(/light mode/i)).toBeInTheDocument();
  });

  it('persists explicit user choices and updates the accessible state', () => {
    setupMatchMedia(false);
    render(<ThemeToggle />);

    const button = screen.getByRole('button', { name: /switch to dark mode/i });
    fireEvent.click(button);

    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    expectDarkRoot();
    expect(
      screen.getByRole('button', { name: /switch to light mode/i })
    ).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(
      screen.getByRole('button', { name: /switch to light mode/i })
    );

    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
    expectLightRoot();
    expect(
      screen.getByRole('button', { name: /switch to dark mode/i })
    ).toHaveAttribute('aria-pressed', 'false');
  });

  it('follows system preference changes only until the user chooses explicitly', () => {
    const mediaQueryList = setupMatchMedia(false);
    render(<ThemeToggle />);

    expectLightRoot();

    act(() => {
      mediaQueryList.dispatch(true);
    });

    expectDarkRoot();
    expect(
      screen.getByRole('button', { name: /switch to light mode/i })
    ).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(
      screen.getByRole('button', { name: /switch to light mode/i })
    );
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
    expectLightRoot();

    act(() => {
      mediaQueryList.dispatch(true);
    });

    expectLightRoot();
    expect(
      screen.getByRole('button', { name: /switch to dark mode/i })
    ).toHaveAttribute('aria-pressed', 'false');
  });

  it('falls back safely when localStorage access is blocked', () => {
    jest.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('blocked storage', 'SecurityError');
    });

    expect(() => render(<ThemeToggle />)).not.toThrow();
    expectLightRoot();

    fireEvent.click(
      screen.getByRole('button', { name: /switch to dark mode/i })
    );

    expectDarkRoot();
    expect(
      screen.getByRole('button', { name: /switch to light mode/i })
    ).toHaveAttribute('aria-pressed', 'true');
  });

  it('falls back safely when storage and media APIs fail', () => {
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked storage');
    });
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked storage');
    });
    window.matchMedia = jest.fn(() => {
      throw new Error('blocked media');
    });

    expect(() => render(<ThemeToggle />)).not.toThrow();
    expectLightRoot();

    fireEvent.click(
      screen.getByRole('button', { name: /switch to dark mode/i })
    );

    expectDarkRoot();
    expect(
      screen.getByRole('button', { name: /switch to light mode/i })
    ).toHaveAttribute('aria-pressed', 'true');
  });
});
