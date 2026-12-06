export const THEME_STORAGE_KEY = 'app-theme';
export const LIGHT_THEME = 'light';
export const DARK_THEME = 'dark';

const DARK_QUERY = '(prefers-color-scheme: dark)';

export function isTheme(value) {
  return value === LIGHT_THEME || value === DARK_THEME;
}

function getWindow() {
  return typeof window === 'undefined' ? undefined : window;
}

function getDocument() {
  return typeof document === 'undefined' ? undefined : document;
}

function getLocalStorage() {
  try {
    return getWindow()?.localStorage;
  } catch {
    return undefined;
  }
}

export function getStoredTheme(storage = getLocalStorage()) {
  try {
    const storedTheme = storage?.getItem(THEME_STORAGE_KEY);
    return isTheme(storedTheme) ? storedTheme : null;
  } catch {
    return null;
  }
}

export function getSystemTheme(currentWindow = getWindow()) {
  try {
    return currentWindow?.matchMedia?.(DARK_QUERY)?.matches
      ? DARK_THEME
      : LIGHT_THEME;
  } catch {
    return LIGHT_THEME;
  }
}

export function resolveTheme({
  storage = getLocalStorage(),
  currentWindow = getWindow(),
} = {}) {
  return getStoredTheme(storage) ?? getSystemTheme(currentWindow);
}

export function applyTheme(theme, currentDocument = getDocument()) {
  const nextTheme = isTheme(theme) ? theme : LIGHT_THEME;
  const root = currentDocument?.documentElement;

  if (!root) {
    return nextTheme;
  }

  root.classList.toggle(DARK_THEME, nextTheme === DARK_THEME);
  root.style.colorScheme = nextTheme;
  return nextTheme;
}

export function persistTheme(theme, storage = getLocalStorage()) {
  if (!isTheme(theme)) {
    return false;
  }

  try {
    storage?.setItem(THEME_STORAGE_KEY, theme);
    return true;
  } catch {
    return false;
  }
}

export function initializeTheme(options) {
  const theme = resolveTheme(options);
  return applyTheme(theme, options?.currentDocument);
}

export function subscribeToSystemThemeChange(
  onThemeChange,
  { storage = getLocalStorage(), currentWindow = getWindow() } = {}
) {
  if (getStoredTheme(storage) || typeof onThemeChange !== 'function') {
    return () => {};
  }

  let mediaQueryList;

  try {
    mediaQueryList = currentWindow?.matchMedia?.(DARK_QUERY);
  } catch {
    return () => {};
  }

  if (!mediaQueryList) {
    return () => {};
  }

  const handleChange = (event) => {
    if (getStoredTheme(storage)) {
      return;
    }

    onThemeChange(event.matches ? DARK_THEME : LIGHT_THEME);
  };

  try {
    mediaQueryList.addEventListener?.('change', handleChange);
    if (mediaQueryList.addEventListener) {
      return () => mediaQueryList.removeEventListener?.('change', handleChange);
    }

    mediaQueryList.addListener?.(handleChange);
    if (mediaQueryList.addListener) {
      return () => mediaQueryList.removeListener?.(handleChange);
    }
  } catch {
    return () => {};
  }

  return () => {};
}
