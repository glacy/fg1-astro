/**
 * Reglas del reto del empujón que se debilita (sin DOM: se pueden probar directamente con Node).
 *
 * Una fuerza horizontal F(x) = F0 − kx empuja un carrito de masa m desde el reposo
 * (x = 0) sobre un piso sin fricción, hasta que se suelta en x = d. Es un empujón:
 * solo vale mientras F ≥ 0, es decir, hasta x = F0/k. Si se intenta empujar más allá,
 * la mano ya no alcanza a hacer fuerza y el carrito se separa en x = F0/k.
 *
 * Trabajo hasta x: W(x) = F0 x − ½ k x² (área bajo la recta F–x), y por el teorema
 * del trabajo y la energía, ½ m v² = W(d). Mientras empuja, m x'' = F0 − kx, así que
 * x(t) = a (1 − cos ωt) con a = F0/k y ω = √(k/m).
 */
import { formatNumber } from './format';

export interface PushConfig {
  /** Empuje inicial (N). */
  F0: number;
  /** Cuánto disminuye el empuje por metro (N/m). */
  k: number;
  /** Masa del carrito con su piloto (kg). */
  m: number;
  /** Rapidez pedida al soltarlo (m/s) y margen aceptado (m/s). */
  vTarget: number;
  tol: number;
  /** Posición del radar y final de la pista (m). */
  xRadar: number;
  xEnd: number;
  /** Región visible en x (m). */
  view: { xMin: number; xMax: number };
  successText: string;
}

export type PushKind = 'hit' | 'slow' | 'fast';

export interface PushOutcome {
  hit: boolean;
  kind: PushKind;
  detail: string;
  /** Donde realmente se suelta: d, o F0/k si se pidió empujar más allá (m). */
  release: number;
  /** ¿Se pidió empujar más allá de x = F0/k? */
  exhausted: boolean;
  /** Rapidez con que sale el carrito (m/s). */
  v: number;
}

/** Posición donde el empuje se anula (m). */
export function pushLimit(cfg: Pick<PushConfig, 'F0' | 'k'>): number {
  return cfg.F0 / cfg.k;
}

/** Empuje en x (N); nulo más allá de F0/k. */
export function forceAt(x: number, cfg: Pick<PushConfig, 'F0' | 'k'>): number {
  return Math.max(0, cfg.F0 - cfg.k * x);
}

/** Trabajo del empuje desde 0 hasta x (J): área bajo la recta, sin pasar de F0/k. */
export function workUpTo(x: number, cfg: Pick<PushConfig, 'F0' | 'k'>): number {
  const xe = Math.min(Math.max(x, 0), pushLimit(cfg));
  return cfg.F0 * xe - 0.5 * cfg.k * xe * xe;
}

/** Rapidez al soltar el carrito en x = d (m/s). */
export function releaseSpeed(d: number, cfg: Pick<PushConfig, 'F0' | 'k' | 'm'>): number {
  return Math.sqrt((2 * workUpTo(d, cfg)) / cfg.m);
}

/**
 * Raíces de F0 d − ½ k d² = ½ m v²: la menor es la distancia de empuje; la mayor
 * cae más allá de F0/k, donde la fórmula daría F < 0 (un jalón), y se descarta.
 * Devuelve null si ni empujando hasta F0/k se alcanza esa rapidez.
 */
export function pushRoots(cfg: Pick<PushConfig, 'F0' | 'k' | 'm' | 'vTarget'>) {
  const a = pushLimit(cfg);
  const disc = a * a - (cfg.m * cfg.vTarget * cfg.vTarget) / cfg.k;
  if (disc < 0) return null;
  const c = Math.sqrt(disc);
  return { d: a - c, rejected: a + c, limit: a };
}

/** Lectura del radar: rapidez redondeada a centésimas (m/s). */
export function radarReading(v: number): number {
  return Math.round(v * 100) / 100;
}

export function evaluatePush(d: number, cfg: PushConfig): PushOutcome {
  const a = pushLimit(cfg);
  const exhausted = d > a;
  const release = Math.min(d, a);
  const v = releaseSpeed(release, cfg);
  // El radar marca centésimas: se decide con su lectura, la misma que ve el estudiante.
  const dv = radarReading(v) - cfg.vTarget;
  const vText = `el radar marcó ${formatNumber(v)} m/s`;
  const dvText = `${formatNumber(Math.abs(dv))} m/s`;
  const pre = exhausted ? `el empuje se anuló en x = ${formatNumber(a)} m y ahí se separó; ` : '';
  if (Math.abs(dv) <= cfg.tol + 1e-9) {
    return { hit: true, kind: 'hit', release, exhausted, v, detail: `${pre}${vText}, dentro del margen` };
  }
  return dv < 0
    ? { hit: false, kind: 'slow', release, exhausted, v, detail: `${pre}${vText}: le faltaron ${dvText}` }
    : { hit: false, kind: 'fast', release, exhausted, v, detail: `${pre}${vText}: se pasó por ${dvText}` };
}

// ── Movimiento ──────────────────────────────────────────────────────

/** Instante en que se suelta el carrito (s): x(t) = a (1 − cos ωt) = release. */
export function releaseTime(release: number, cfg: Pick<PushConfig, 'F0' | 'k' | 'm'>): number {
  const a = pushLimit(cfg);
  const w = Math.sqrt(cfg.k / cfg.m);
  return Math.acos(Math.max(-1, Math.min(1, 1 - release / a))) / w;
}

/** Duración del recorrido animado: empuje y luego rodar hasta el final de la pista (s). */
export function runDuration(o: PushOutcome, cfg: PushConfig): number {
  const tr = releaseTime(o.release, cfg);
  return o.v > 1e-9 ? tr + Math.max(0, cfg.xEnd - o.release) / o.v : tr;
}

/** Posición, rapidez y empuje del carrito en el instante t. */
export function cartAt(t: number, o: PushOutcome, cfg: PushConfig): { x: number; v: number; F: number; pushing: boolean } {
  const a = pushLimit(cfg);
  const w = Math.sqrt(cfg.k / cfg.m);
  const tr = releaseTime(o.release, cfg);
  if (t < tr) {
    const x = a * (1 - Math.cos(w * t));
    return { x, v: a * w * Math.sin(w * t), F: forceAt(x, cfg), pushing: true };
  }
  return { x: o.release + o.v * (t - tr), v: o.v, F: 0, pushing: false };
}
