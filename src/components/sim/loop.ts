/**
 * Reglas del reto del rizo vertical (sin DOM: se pueden probar directamente con Node).
 *
 * Un carrito recorre por dentro un rizo circular vertical de radio R con rapidez
 * constante v (su motor la mantiene). El ángulo φ se mide desde el punto más bajo,
 * en el sentido del movimiento, y la normal vale N(φ) = m (v²/R + g cos φ).
 * Si v² < gR, la normal se anula en cos φ* = −v²/(gR) (entre 90° y 180°): el carrito
 * pierde contacto y sigue un tiro parabólico hasta volver a chocar con la pista,
 * lo que ocurre (resolviendo |P(t) − C| = R) en t = 4 v sin φ* / g.
 *
 * Coordenadas del mundo: suelo en y = 0; el rizo toca el suelo en x = xLoop,
 * así que su centro está en (xLoop, R). El carrito llega por la izquierda, da la
 * vuelta en sentido antihorario y sale por la derecha.
 */
import { formatNumber } from './format';

export interface LoopConfig {
  /** Radio del rizo (m). */
  R: number;
  /** Masa del carrito (kg); no afecta la rapidez mínima, solo el valor de N. */
  m: number;
  g: number;
  /**
   * Tolerancia relativa respecto a la rapidez mínima: acierta si
   * (1 − below)·v_mín ≤ v ≤ (1 + above)·v_mín.
   */
  below: number;
  above: number;
  /** Posiciones sobre el suelo (m): salida del carrito, base del rizo y final de la pista. */
  xStart: number;
  xLoop: number;
  xEnd: number;
  /** Región visible: x de 0 a xMax, y de 0 a yMax (m). */
  view: { xMax: number; yMax: number };
  successText: string;
}

export type LoopKind = 'fall' | 'hit' | 'over';

export interface LoopOutcome {
  hit: boolean;
  kind: LoopKind;
  detail: string;
  /** Ángulo (rad, desde abajo) donde la normal se anula; null si v² ≥ gR. */
  phiLoss: number | null;
  /** Tiempo de vuelo libre hasta volver a tocar la pista (s); 0 si nunca se despega. */
  tFlight: number;
  /** Mayor separación entre el carrito y la pista durante el vuelo (m). */
  maxGap: number;
  /** Normal en la cima, m (v²/R − g) (N); negativa si haría falta que la pista jalara. */
  nTop: number;
}

export interface Pose {
  x: number;
  y: number;
  /** Ángulo del carrito: 0 = horizontal sobre el suelo; crece en sentido antihorario (rad). */
  heading: number;
  /** Normal en este instante (N); 0 en el aire o null fuera del rizo (tramos rectos: N = mg). */
  N: number;
  /** En el rizo (φ en rad desde abajo), o null en los tramos rectos y en el aire. */
  phi: number | null;
  airborne: boolean;
}

const TAU = 2 * Math.PI;
const DEG = 180 / Math.PI;

/** Rapidez mínima para completar el rizo sin perder contacto: √(gR). */
export function minSpeed(cfg: Pick<LoopConfig, 'R' | 'g'>): number {
  return Math.sqrt(cfg.g * cfg.R);
}

/** Normal sobre el carrito en el ángulo φ (rad, desde abajo), con rapidez constante v. */
export function normalAt(phi: number, v: number, cfg: Pick<LoopConfig, 'R' | 'g' | 'm'>): number {
  return cfg.m * ((v * v) / cfg.R + cfg.g * Math.cos(phi));
}

/** Ángulo donde la normal se anula (rad, desde abajo), o null si nunca se anula. */
export function contactLossAngle(v: number, cfg: Pick<LoopConfig, 'R' | 'g'>): number | null {
  const c = -(v * v) / (cfg.g * cfg.R);
  return c < -1 ? null : Math.acos(c);
}

/** Vuelo libre desde el punto de despegue: duración hasta volver a la pista y separación máxima. */
export function flightAfterLoss(v: number, phi: number, cfg: Pick<LoopConfig, 'R' | 'g'>) {
  const vy = v * Math.sin(phi);
  const tFlight = (4 * vy) / cfg.g;
  // |P − C|² − R² = g t³ (g t / 4 − v_y): mínimo en t = 3 v_y / g.
  const f = (-27 * vy ** 4) / (4 * cfg.g * cfg.g);
  const maxGap = cfg.R - Math.sqrt(Math.max(0, cfg.R * cfg.R + f));
  return { tFlight, maxGap };
}

const fmt = (x: number, d = 2) => formatNumber(x, d);

export function evaluateLoop(v: number, cfg: LoopConfig): LoopOutcome {
  const vMin = minSpeed(cfg);
  const weight = cfg.m * cfg.g;
  const nTop = normalAt(Math.PI, v, cfg);
  const phiLoss = contactLossAngle(v, cfg);
  const { tFlight, maxGap } = phiLoss === null ? { tFlight: 0, maxGap: 0 } : flightAfterLoss(v, phiLoss, cfg);
  const base = { phiLoss, tFlight, maxGap, nTop };

  if (v < (1 - cfg.below) * vMin) {
    const before = Math.round((Math.PI - phiLoss!) * DEG);
    return {
      ...base,
      hit: false,
      kind: 'fall',
      detail: `perdió contacto ${before}° antes de la cima (ahí N = 0) y cayó: le faltó rapidez`,
    };
  }
  if (v > (1 + cfg.above) * vMin) {
    const pct = Math.round((100 * nTop) / weight);
    return {
      ...base,
      hit: false,
      kind: 'over',
      detail: `completó el rizo, pero en la cima N = ${fmt(nTop)} N (${pct} % del peso): aún puedes ir más lento`,
    };
  }
  const mm = maxGap * 1000;
  const how =
    nTop >= 0.005
      ? `en la cima N = ${fmt(nTop)} N ≈ 0`
      : mm >= 0.05
        ? `en la cima N ≈ 0 (se separó apenas ${fmt(mm, 1)} mm)`
        : 'en la cima N ≈ 0';
  return { ...base, hit: true, kind: 'hit', detail: `${how}: justo la rapidez mínima` };
}

/** Duración total del recorrido animado (s): hasta el final de la pista o hasta el choque. */
export function runDuration(v: number, o: LoopOutcome, cfg: LoopConfig): number {
  const approach = (cfg.xLoop - cfg.xStart) / v;
  if (o.kind === 'fall') return approach + (o.phiLoss! * cfg.R) / v + o.tFlight;
  return approach + (TAU * cfg.R) / v + (cfg.xEnd - cfg.xLoop) / v;
}

/**
 * Posición del carrito en el instante t. En un acierto con v apenas menor que √(gR)
 * el vuelo dura poco y se separa menos de unos milímetros: se dibuja sobre la pista.
 */
export function poseAt(t: number, v: number, o: LoopOutcome, cfg: LoopConfig): Pose {
  const { R, xLoop, xStart } = cfg;
  const weight = cfg.m * cfg.g;
  const tA = (xLoop - xStart) / v;
  if (t <= tA) return { x: xStart + v * t, y: 0, heading: 0, N: weight, phi: null, airborne: false };

  const omega = v / R;
  const phiEnd = o.kind === 'fall' ? o.phiLoss! : TAU;
  const tL = tA + phiEnd / omega;
  if (t <= tL) {
    const phi = omega * (t - tA);
    return { x: xLoop + R * Math.sin(phi), y: R - R * Math.cos(phi), heading: phi, N: Math.max(0, normalAt(phi, v, cfg)), phi, airborne: false };
  }

  if (o.kind === 'fall') {
    const p = phiEnd;
    const tau = Math.min(t - tL, o.tFlight);
    return {
      x: xLoop + R * Math.sin(p) + v * Math.cos(p) * tau,
      y: R - R * Math.cos(p) + v * Math.sin(p) * tau - 0.5 * cfg.g * tau * tau,
      // Sin torque respecto a su centro de masa, el carrito sigue girando con ω = v/R.
      heading: p + omega * tau,
      N: 0,
      phi: null,
      airborne: true,
    };
  }
  return { x: xLoop + v * (t - tL), y: 0, heading: TAU, N: weight, phi: null, airborne: false };
}

/** Puntos de despegue y de choque de un intento que cae (m), para marcarlos en el dibujo. */
export function fallPoints(v: number, o: LoopOutcome, cfg: LoopConfig) {
  if (o.kind !== 'fall') return null;
  const tA = (cfg.xLoop - cfg.xStart) / v;
  const tL = tA + (o.phiLoss! * cfg.R) / v;
  const loss = poseAt(tL, v, o, cfg);
  const land = poseAt(tL + o.tFlight, v, o, cfg);
  return { tLoss: tL, loss, land, vx: v * Math.cos(o.phiLoss!), vy: v * Math.sin(o.phiLoss!) };
}
