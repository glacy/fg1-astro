/**
 * Física del tiro parabólico sin resistencia del aire.
 *
 * Unidades SI; ángulos en grados. Eje y positivo hacia arriba, origen en el
 * suelo justo debajo del punto de lanzamiento (que está a una altura h0 ≥ 0).
 */
import { formatNumber } from './format';

export interface LaunchParams {
  /** Rapidez inicial (m/s). */
  v0: number;
  /** Ángulo de elevación respecto a la horizontal (grados). */
  angleDeg: number;
  /** Altura del punto de lanzamiento sobre el suelo (m). */
  h0: number;
  /** Aceleración de la gravedad (m/s²). */
  g: number;
}

export interface LaunchState {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export interface LaunchSummary {
  v0x: number;
  v0y: number;
  /** Instante de la altura máxima; 0 si el lanzamiento no sube. */
  tApex: number;
  xApex: number;
  /** Altura máxima sobre el punto de lanzamiento (H). */
  rise: number;
  /** Altura máxima sobre el suelo (h0 + H). */
  yMax: number;
  /** Tiempo hasta llegar al suelo (y = 0). */
  tFlight: number;
  /** Distancia horizontal recorrida hasta llegar al suelo (R). */
  range: number;
  vyImpact: number;
  speedImpact: number;
  /** Ángulo de la velocidad al impactar, respecto a la horizontal (grados, negativo hacia abajo). */
  impactAngleDeg: number;
}

const DEG = Math.PI / 180;

export function stateAt(p: LaunchParams, t: number): LaunchState {
  const vx = p.v0 * Math.cos(p.angleDeg * DEG);
  const vy0 = p.v0 * Math.sin(p.angleDeg * DEG);
  return {
    x: vx * t,
    y: p.h0 + vy0 * t - 0.5 * p.g * t * t,
    vx,
    vy: vy0 - p.g * t,
  };
}

export function summarize(p: LaunchParams): LaunchSummary {
  const { vx: v0x, vy: v0y } = stateAt(p, 0);
  const rises = v0y > 0;
  const tApex = rises ? v0y / p.g : 0;
  const rise = rises ? (v0y * v0y) / (2 * p.g) : 0;
  // Raíz positiva de h0 + v0y·t − ½·g·t² = 0.
  const tFlight = (v0y + Math.sqrt(v0y * v0y + 2 * p.g * p.h0)) / p.g;
  const vyImpact = v0y - p.g * tFlight;
  return {
    v0x,
    v0y,
    tApex,
    xApex: v0x * tApex,
    rise,
    yMax: p.h0 + rise,
    tFlight,
    range: v0x * tFlight,
    vyImpact,
    speedImpact: Math.hypot(v0x, vyImpact),
    impactAngleDeg: Math.atan2(vyImpact, v0x) / DEG,
  };
}

/**
 * Región que contiene la trayectoria para *cualquier* ángulo con la rapidez y
 * altura dadas: así el marco no cambia mientras se mueve el ángulo, y las
 * trayectorias de distintos ángulos se pueden comparar a la vista.
 */
export function angleIndependentBounds(v0: number, h0: number, g: number) {
  const xMax = (v0 / g) * Math.sqrt(v0 * v0 + 2 * g * h0);
  const yMax = h0 + (v0 * v0) / (2 * g);
  return { xMax: Math.max(xMax, 1), yMax: Math.max(yMax, 1) };
}

/** Paso "redondo" (1, 2 o 5 × 10ⁿ) mayor o igual que `raw`. */
export function niceStep(raw: number): number {
  const mag = 10 ** Math.floor(Math.log10(raw));
  const n = raw / mag;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * mag;
}

// ── Textos (coma decimal, como en el material del curso) ──────────────────

/** Reexportados para quienes ya los importaban desde aquí. */
export { formatAngle, formatNumber } from './format';

/** Textos del panel de resultados, indexados por `data-out`. */
export function resultTexts(s: LaunchSummary): Record<string, string> {
  return {
    v0x: formatNumber(s.v0x),
    v0y: formatNumber(s.v0y),
    tApex: formatNumber(s.tApex),
    rise: formatNumber(s.rise),
    yMax: formatNumber(s.yMax),
    tFlight: formatNumber(s.tFlight),
    range: formatNumber(s.range),
    speedImpact: formatNumber(s.speedImpact),
    impactAngleDeg: formatNumber(s.impactAngleDeg, 1),
  };
}

/** Textos de los valores instantáneos, indexados por `data-live`. */
export function liveTexts(st: LaunchState, t: number): Record<string, string> {
  return {
    t: formatNumber(t),
    x: formatNumber(st.x),
    y: formatNumber(st.y),
    vx: formatNumber(st.vx),
    vy: formatNumber(st.vy),
    speed: formatNumber(Math.hypot(st.vx, st.vy)),
  };
}
