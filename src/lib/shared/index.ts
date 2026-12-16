export { COURSE_CONFIG, COURSE_STATUS, UI_CONFIG, THEME_CONFIG } from './config';
export type { } from './config';

export { getStoredTheme, getPreferredTheme, getInitialTheme, applyTheme, isDarkMode, toggleTheme, setupTheme, onThemeChange } from './theme';

export { isMobile, onMobileChange } from './media';