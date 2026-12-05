export const THEMES = [
  { id: 'iris', label: 'Iris', swatch: '#5b4cf5', description: 'Light, violet accent' },
  { id: 'volt', label: 'Volt', swatch: '#c8f04a', description: 'Dark, electric lime' },
  { id: 'clay', label: 'Clay', swatch: '#c8553d', description: 'Warm paper, terracotta' },
] as const;

export type ThemeId = typeof THEMES[number]['id'];
export const DEFAULT_THEME: ThemeId = 'iris';
export const THEME_STORAGE_KEY = 'falsepay-theme';
