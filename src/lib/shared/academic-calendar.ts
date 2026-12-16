/**
 * Semana del curso según el calendario oficial del TEC (src/lib/shared/tec-calendar.json,
 * generado por scripts/sync-tec-calendar.mjs). Funciones puras, sin DOM ni APIs de Node.
 *
 * Reglas:
 * - Durante el periodo lectivo de un semestre, la semana N es la N-ésima semana con
 *   lecciones desde el lunes de inicio. Las semanas de vacaciones (Semana Santa) no
 *   cuentan: mientras duran, sigue disponible la última semana lectiva.
 * - El primer día del periodo lectivo de un semestre nuevo el sitio "se reinicia":
 *   solo la semana 1 queda disponible.
 * - Entre semestres (evaluaciones finales, vacaciones) quedan disponibles todas las
 *   semanas del semestre que terminó.
 * - Las fechas son días en hora de Costa Rica (UTC−6, sin horario de verano).
 */
import calendarData from './tec-calendar.json';

export interface SemesterBreak {
  name: string;
  start: string;
  end: string;
}

export interface Semester {
  id: string;
  label: string;
  /** Primer y último día del periodo lectivo (AAAA-MM-DD). */
  start: string;
  end: string;
  lessonWeeks: number;
  breaks: SemesterBreak[];
  finalsEnd: string | null;
  source: string;
}

export interface CourseStatus {
  /** Día evaluado (AAAA-MM-DD, hora de Costa Rica). */
  today: string;
  /** Semestre en curso o, entre semestres, el último que terminó. */
  semester: Semester | null;
  phase: 'lectivo' | 'entre-semestres' | 'sin-calendario';
  /** Semana lectiva (1…lessonWeeks) durante el periodo lectivo; null fuera de él. */
  lessonWeek: number | null;
  /** Semanas del curso disponibles en el sitio (1…totalWeeks). */
  maxCurrentWeek: number;
  /** Día en que este estado deja de ser válido (para reconstruir el sitio); null si no se sabe. */
  nextChange: string | null;
}

export const SEMESTERS: Semester[] = [...(calendarData.semesters as Semester[])].sort((a, b) => a.start.localeCompare(b.start));

const DAY_MS = 86_400_000;
const COSTA_RICA_OFFSET_MS = -6 * 3_600_000;

/** "AAAA-MM-DD" → días desde 1970-01-01. */
function dayNumber(date: string): number {
  return Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10))) / DAY_MS;
}

function isoDate(day: number): string {
  return new Date(day * DAY_MS).toISOString().slice(0, 10);
}

/** Lunes de la semana del día dado (1970-01-01 fue jueves). */
function mondayOf(day: number): number {
  return day - ((day + 3) % 7);
}

/** Fecha de hoy en Costa Rica. */
export function costaRicaToday(now: Date = new Date()): string {
  return new Date(now.getTime() + COSTA_RICA_OFFSET_MS).toISOString().slice(0, 10);
}

/** Semana lectiva (1…lessonWeeks) del día dado, o null si está fuera del periodo lectivo. */
export function lessonWeekOn(semester: Semester, date: string): number | null {
  const day = dayNumber(date);
  if (day < dayNumber(semester.start) || day > dayNumber(semester.end)) return null;
  const firstMonday = mondayOf(dayNumber(semester.start));
  const thisMonday = mondayOf(day);
  const breakMondays = new Set(semester.breaks.map((b) => mondayOf(dayNumber(b.start))));
  let week = 0;
  for (let monday = firstMonday; monday <= thisMonday; monday += 7) {
    if (!breakMondays.has(monday)) week++;
  }
  return Math.min(Math.max(week, 1), semester.lessonWeeks);
}

/** Estado del curso el día `today` según los semestres dados. */
export function courseStatus(totalWeeks: number, today: string, semesters: Semester[] = SEMESTERS): CourseStatus {
  if (!semesters.length) {
    return { today, semester: null, phase: 'sin-calendario', lessonWeek: null, maxCurrentWeek: totalWeeks, nextChange: null };
  }
  const day = dayNumber(today);
  const current = semesters.find((s) => dayNumber(s.start) <= day && day <= dayNumber(s.end));
  if (current) {
    const lessonWeek = lessonWeekOn(current, today);
    const nextMonday = mondayOf(day) + 7;
    const afterEnd = dayNumber(current.end) + 1;
    return {
      today,
      semester: current,
      phase: 'lectivo',
      lessonWeek,
      maxCurrentWeek: Math.min(lessonWeek ?? 1, totalWeeks),
      nextChange: isoDate(Math.min(nextMonday, afterEnd)),
    };
  }
  const previous = [...semesters].reverse().find((s) => dayNumber(s.end) < day) ?? null;
  const upcoming = semesters.find((s) => dayNumber(s.start) > day) ?? null;
  return {
    today,
    semester: previous ?? upcoming,
    phase: 'entre-semestres',
    lessonWeek: null,
    maxCurrentWeek: totalWeeks,
    nextChange: upcoming?.start ?? null,
  };
}
