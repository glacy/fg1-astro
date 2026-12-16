#!/usr/bin/env node
/**
 * Sincroniza src/lib/shared/tec-calendar.json con el calendario oficial del TEC.
 *
 * Fuente: https://www.tec.ac.cr/calendario-institucional → página de cada año
 * (/calendario-institucional-academico-AAAA) → enlaces "Semestre y Verano" y
 * "Asuetos y vacaciones". De la primera se leen, para cada semestre, el periodo
 * lectivo, las semanas lectivas y las evaluaciones finales; de la segunda, los
 * bloques de vacaciones (Semana Santa) que interrumpen las lecciones.
 *
 * Uso:
 *   node scripts/sync-tec-calendar.mjs           actualiza el JSON (falla si no puede leer el TEC)
 *   node scripts/sync-tec-calendar.mjs --soft    igual, pero nunca falla (para el build)
 *   node scripts/sync-tec-calendar.mjs --check   solo informa; no escribe
 *   node scripts/sync-tec-calendar.mjs --html-dir DIR   lee páginas guardadas (pruebas sin red)
 *
 * Sin dependencias: Node 20.3+ (fetch y AbortSignal.any globales).
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DATA_FILE = join(ROOT, 'src/lib/shared/tec-calendar.json');
const BASE = 'https://www.tec.ac.cr';
const INDEX = `${BASE}/calendario-institucional`;
// tec.ac.cr a veces tarda >15 s por página. Cada pedido tiene 30 s y un reintento, pero
// toda la sincronización se corta a los 90 s para no trabar el build si el sitio está caído.
const TIMEOUT_MS = 30_000;
const DEADLINE = AbortSignal.timeout(90_000);

const args = process.argv.slice(2);
const SOFT = args.includes('--soft');
const CHECK = args.includes('--check');
const htmlDirArg = args.indexOf('--html-dir');
const HTML_DIR = htmlDirArg >= 0 ? args[htmlDirArg + 1] : null;

const log = (msg) => console.log(`[calendario TEC] ${msg}`);
const warn = (msg) => console.warn(`[calendario TEC] ⚠ ${msg}`);

// ---------------------------------------------------------------------------
// Descarga

async function getPage(path) {
  if (HTML_DIR) {
    const file = join(HTML_DIR, `${path.replace(/^\//, '').replace(/\//g, '_') || 'index'}.html`);
    if (!existsSync(file)) throw new Error(`no existe ${file}`);
    return readFileSync(file, 'utf8');
  }
  const url = path.startsWith('http') ? path : `${BASE}${path}`;
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'user-agent': 'fg1-astro calendar sync (+https://fg1-astro.vercel.app)' },
        signal: AbortSignal.any([AbortSignal.timeout(TIMEOUT_MS), DEADLINE]),
        redirect: 'follow',
      });
      if (res.status >= 500) throw new Error(`${url} respondió ${res.status}`);
      if (!res.ok) throw Object.assign(new Error(`${url} respondió ${res.status}`), { final: true });
      return await res.text();
    } catch (e) {
      if (e.final || attempt >= 2 || DEADLINE.aborted) throw e;
    }
  }
}

// ---------------------------------------------------------------------------
// HTML mínimo: tablas → filas de celdas con colspan expandido

const ENTITIES = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', ntilde: 'ñ', Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú', Ntilde: 'Ñ' };
const decode = (s) => s
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
  .replace(/&([a-zA-Z]+);/g, (m, name) => ENTITIES[name] ?? m);
const cellText = (html) => decode(html.replace(/<br\s*\/?>/gi, ' ').replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();

/** Tablas del documento como matrices de texto, repitiendo las celdas con colspan. */
function tables(html) {
  return [...html.matchAll(/<table[\s\S]*?<\/table>/gi)].map((t) =>
    [...t[0].matchAll(/<tr[\s\S]*?<\/tr>/gi)].map((row) =>
      [...row[0].matchAll(/<t[hd]([^>]*)>([\s\S]*?)<\/t[hd]>/gi)].flatMap((c) => {
        const span = Number(/colspan\s*=\s*"?(\d+)/i.exec(c[1])?.[1] ?? 1);
        return Array(span).fill(cellText(c[2]));
      }),
    ),
  );
}

/** href del primer enlace cuyo texto contiene `label` (sin distinguir mayúsculas ni tildes). */
function findLink(html, label) {
  const norm = (s) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
  for (const m of html.matchAll(/<a\s[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)) {
    if (norm(cellText(m[2])).includes(norm(label))) return m[1];
  }
  return null;
}

// ---------------------------------------------------------------------------
// Fechas

const MONTHS = { enero: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6, julio: 7, agosto: 8, septiembre: 9, setiembre: 9, octubre: 10, noviembre: 11, diciembre: 12 };
const iso = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

/** "16-02-26", "14/12/26" o "5/10/2026" → "2026-02-16"; null si no es una fecha. */
function parseNumericDate(s) {
  const m = /^(\d{1,2})[-/](\d{1,2})[-/](\d{2}|\d{4})$/.exec(s.trim());
  if (!m) return null;
  const y = m[3].length === 2 ? 2000 + Number(m[3]) : Number(m[3]);
  return iso(y, Number(m[2]), Number(m[1]));
}

/** "lunes 30 de marzo de 2026" o "lunes, 22 de marzo de 2027" → "2026-03-30". */
function parseLongDate(s) {
  const m = /(\d{1,2})\s+de\s+([a-záéíóú]+)\s+(?:de|del)\s+(\d{4})/i.exec(s);
  const month = m && MONTHS[m[2].toLowerCase()];
  return month ? iso(Number(m[3]), month, Number(m[1])) : null;
}

// ---------------------------------------------------------------------------
// Lectura de las páginas

/**
 * Semestres de la tabla "Periodo lectivo" de la página "Semestre y Verano".
 * Devuelve [{ label, start, end, lessonWeeks, finalsEnd }] solo para "I/II Semestre AAAA".
 */
function parseSemesters(html) {
  for (const rows of tables(html)) {
    const lectivo = rows.find((r) => /^periodo lectivo$/i.test(r[0] ?? ''));
    if (!lectivo) continue;
    // Fila de encabezado con los nombres de los periodos (cada uno ocupa dos columnas: inicio y fin).
    const header = rows.find((r) => r.some((c) => /semestre\s+\d{4}/i.test(c)));
    const weeksRow = rows.find((r) => r.some((c) => /semanas lectivas/i.test(c)));
    const finals = rows.find((r) => /^evaluaciones y actividades finales$/i.test(r[0] ?? ''));
    if (!header) continue;
    // El encabezado no tiene la celda "ACTIVIDADES" (rowspan): alinear por la derecha.
    const dataCols = lectivo.length - 1;
    const names = header.slice(-dataCols);
    const weeks = weeksRow ? weeksRow.slice(-dataCols) : [];
    const out = [];
    for (let i = 0; i + 1 < dataCols; i += 2) {
      const name = names[i];
      const m = /^(I{1,2})\s+semestre\s+(\d{4})$/i.exec(name ?? '');
      if (!m) continue;
      const start = parseNumericDate(lectivo[1 + i]);
      const end = parseNumericDate(lectivo[2 + i]);
      if (!start || !end) continue;
      out.push({
        label: `${m[1].toUpperCase()} semestre ${m[2]}`,
        start,
        end,
        lessonWeeks: Number(/(\d+)\s+semanas/i.exec(weeks[i] ?? '')?.[1] ?? 16),
        finalsEnd: (finals && parseNumericDate(finals[2 + i])) || null,
      });
    }
    if (out.length) return out;
  }
  return [];
}

/** Bloques de vacaciones (Semana Santa, Medio Año, …) de la página "Asuetos y vacaciones". */
function parseVacations(html) {
  for (const rows of tables(html)) {
    const blocks = rows
      .map((r) => {
        const dates = r.map(parseLongDate).filter(Boolean);
        const name = (r[0] ?? '').replace(/\s*\(\d+\)\s*$/, '').trim();
        return dates.length >= 2 && name ? { name, start: dates[0], end: dates[dates.length - 1] } : null;
      })
      .filter(Boolean);
    if (blocks.some((b) => /semana santa/i.test(b.name))) return blocks;
  }
  return [];
}

// ---------------------------------------------------------------------------
// Semanas

const DAY = 86400000;
const toDay = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / DAY;
const mondayOf = (d) => d - ((d + 3) % 7); // días desde 1970-01-01 (jueves) → lunes de esa semana

/** Semanas de calendario del periodo y semanas sin lecciones (vacaciones de 3+ días hábiles). */
function countWeeks(sem, vacations) {
  const first = mondayOf(toDay(sem.start));
  const last = mondayOf(toDay(sem.end));
  const calendarWeeks = (last - first) / 7 + 1;
  const breaks = vacations.filter((v) => {
    const a = Math.max(toDay(v.start), first);
    const b = Math.min(toDay(v.end), last + 4);
    if (b < a) return false;
    let weekdays = 0;
    for (let d = a; d <= b; d++) if ((d + 3) % 7 < 5) weekdays++;
    return weekdays >= 3;
  });
  return { calendarWeeks, breaks };
}

// ---------------------------------------------------------------------------

async function readYear(year) {
  const index = await getPage(`/calendario-institucional-academico-${year}`);
  const semPath = findLink(index, 'Semestre y Verano');
  const vacPath = findLink(index, 'Asuetos y vacaciones');
  if (!semPath) throw new Error(`no encontré el enlace "Semestre y Verano" del ${year}`);
  const semesters = parseSemesters(await getPage(semPath));
  let vacations = [];
  if (vacPath) {
    try { vacations = parseVacations(await getPage(vacPath)); } catch (e) { warn(`vacaciones ${year}: ${e.message}`); }
  } else {
    warn(`no encontré el enlace "Asuetos y vacaciones" del ${year}`);
  }
  return semesters
    .filter((s) => s.start.startsWith(String(year)))
    .map((s) => {
      const { calendarWeeks, breaks } = countWeeks(s, vacations);
      if (calendarWeeks - breaks.length !== s.lessonWeeks) {
        warn(`${s.label}: ${calendarWeeks} semanas de calendario − ${breaks.length} de vacaciones ≠ ${s.lessonWeeks} lectivas`);
      }
      return {
        id: `${year}-${s.label.startsWith('II') ? 'II' : 'I'}`,
        label: s.label,
        start: s.start,
        end: s.end,
        lessonWeeks: s.lessonWeeks,
        breaks: breaks.map(({ name, start, end }) => ({ name, start, end })),
        finalsEnd: s.finalsEnd,
        source: semPath.startsWith('http') ? semPath : `${BASE}${semPath}`,
      };
    });
}

async function main() {
  const current = existsSync(DATA_FILE) ? JSON.parse(readFileSync(DATA_FILE, 'utf8')) : { semesters: [] };
  const thisYear = new Date().getUTCFullYear();
  const found = [];
  const years = [thisYear - 1, thisYear, thisYear + 1];
  const results = await Promise.allSettled(years.map(readYear));
  results.forEach((r, i) => {
    const year = years[i];
    if (r.status === 'fulfilled') {
      if (r.value.length) log(`${year}: ${r.value.map((s) => `${s.label} (${s.start} → ${s.end})`).join('; ')}`);
      found.push(...r.value);
    } else {
      // El calendario del año siguiente puede no estar publicado todavía y el del anterior
      // puede haberse archivado: solo el del año en curso es un problema.
      (year === thisYear ? warn : log)(`${year}: ${r.reason?.message ?? r.reason}`);
    }
  });
  if (!found.length) throw new Error(`no pude leer ningún semestre de ${INDEX}`);

  const byId = new Map(current.semesters.map((s) => [s.id, s]));
  for (const s of found) byId.set(s.id, s);
  const semesters = [...byId.values()].sort((a, b) => a.start.localeCompare(b.start));
  const next = { source: INDEX, semesters };
  const changed = JSON.stringify(next) !== JSON.stringify(current);
  if (!changed) return log('sin cambios.');
  if (CHECK) return log('hay cambios (no se escribió nada por --check).');
  writeFileSync(DATA_FILE, `${JSON.stringify(next, null, 2)}\n`);
  log(`actualizado ${DATA_FILE.replace(ROOT, '.')}.`);
}

main().catch((e) => {
  const msg = `no se pudo sincronizar: ${e.message}. Se usa el calendario guardado.`;
  if (SOFT) { warn(msg); return; }
  console.error(`[calendario TEC] ✗ ${msg}`);
  process.exitCode = 1;
});
