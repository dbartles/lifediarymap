export type Theme = 'terminal' | 'oregon-trail';

const THEMES: Theme[] = ['terminal', 'oregon-trail'];

function createThemeStore() {
  let theme = $state<Theme>('terminal');

  return {
    get current() { return theme; },
    set(t: Theme) {
      theme = t;
      if (typeof document !== 'undefined') {
        document.documentElement.setAttribute('data-theme', t);
        localStorage.setItem('diary-theme', t);
      }
    },
    init() {
      if (typeof localStorage !== 'undefined') {
        const stored = localStorage.getItem('diary-theme') as Theme;
        if (stored && THEMES.includes(stored)) {
          this.set(stored);
          return;
        }
      }
      // Apply default
      if (typeof document !== 'undefined') {
        document.documentElement.setAttribute('data-theme', theme);
      }
    },
  };
}

export const themeStore = createThemeStore();
