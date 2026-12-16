import { costaRicaToday, courseStatus } from './academic-calendar';

const TOTAL_WEEKS = 16;

/**
 * Día con el que se calcula la semana: hoy en Costa Rica, o COURSE_TODAY=AAAA-MM-DD
 * para probar otra fecha (p. ej. `COURSE_TODAY=2027-02-15 pnpm dev`).
 */
const todayOverride = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.COURSE_TODAY;
const today = todayOverride && /^\d{4}-\d{2}-\d{2}$/.test(todayOverride) ? todayOverride : costaRicaToday();

/** Semestre y semana actuales según el calendario oficial del TEC (ver academic-calendar.ts). */
export const COURSE_STATUS = courseStatus(TOTAL_WEEKS, today);

const semester = COURSE_STATUS.semester?.label ?? '';

export const COURSE_CONFIG = {
  name: 'Física General I',
  institution: 'Tecnológico de Costa Rica',
  /** Se calcula del calendario del TEC (p. ej. "I semestre 2027"); cambia el primer día lectivo. */
  semester,
  totalWeeks: TOTAL_WEEKS,
  /** Semanas disponibles: la semana lectiva actual, o todas entre semestres. */
  maxCurrentWeek: COURSE_STATUS.maxCurrentWeek,
  contactEmail: 'glacy@tec.ac.cr',
  githubRepository: 'https://github.com/glacy/fg1-astro',
  description: `Documentación para el curso de Física General I${semester ? ` - ${semester}` : ''}`,
};

export const BUILD_INFO = {
  date: 'dev',
  version: '0.0.0',
};

export const UI_CONFIG = {
  animations: {
    transition: 0.3,
    sectionEntrance: 0.4,
    sectionDelay: 0.1,
  },
  breakpoints: {
    sm: 640,
    md: 768,
    lg: 1024,
    xl: 1280,
  },
};

export const THEME_CONFIG = {
  defaultDarkMode: true,
  colors: {
    dark: {
      bg: '#0b0f19',
      surface: '#161d2a',
      border: 'white/5',
      text: {
        primary: 'slate-200',
        secondary: 'slate-400',
        tertiary: 'slate-600',
      },
    },
    light: {
      bg: 'gray-50',
      surface: 'white',
      border: 'gray-200',
      text: {
        primary: 'slate-800',
        secondary: 'slate-600',
        tertiary: 'slate-500',
      },
    },
  },
};