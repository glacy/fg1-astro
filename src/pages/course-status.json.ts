import type { APIRoute } from 'astro';
import { COURSE_STATUS } from '../lib/shared';

export const prerender = true;

/**
 * Estado del curso con el que se construyó el sitio. Lo consulta el workflow
 * .github/workflows/semana-actual.yml para saber cuándo hay que reconstruir:
 * en cuanto llega `nextChange` (lunes de la semana siguiente, inicio de semestre…).
 */
export const GET: APIRoute = () => {
  const { today, semester, phase, lessonWeek, maxCurrentWeek, nextChange } = COURSE_STATUS;
  const body = {
    builtOn: today,
    semester: semester ? { id: semester.id, label: semester.label, start: semester.start, end: semester.end } : null,
    phase,
    lessonWeek,
    maxCurrentWeek,
    nextChange,
  };
  return new Response(JSON.stringify(body, null, 2), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
