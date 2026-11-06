import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useUiStore } from './uiStore';

beforeEach(() => {
  localStorage.clear();
  useUiStore.setState({ themeMode: 'light', language: 'en' });
});

afterEach(() => {
  localStorage.clear();
});

describe('uiStore', () => {
  it('toggles the theme between light and dark', () => {
    expect(useUiStore.getState().themeMode).toBe('light');
    useUiStore.getState().toggleTheme();
    expect(useUiStore.getState().themeMode).toBe('dark');
    useUiStore.getState().toggleTheme();
    expect(useUiStore.getState().themeMode).toBe('light');
  });

  it('sets the theme mode directly', () => {
    useUiStore.getState().setThemeMode('dark');
    expect(useUiStore.getState().themeMode).toBe('dark');
  });

  it('sets the language', () => {
    useUiStore.getState().setLanguage('en');
    expect(useUiStore.getState().language).toBe('en');
  });
});
