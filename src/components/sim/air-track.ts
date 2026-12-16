/**
 * Reglas del reto "acople en el riel de aire" (semana 11). Sin DOM: se prueba con Node.
 *
 * Dos carritos se acercan sobre un riel de aire (sin fricción) y quedan pegados con
 * velcro: choque perfectamente inelástico. Se conserva la cantidad de movimiento,
 *   m_A v_A + m_B v_B = (m_A + m_B) v',
 * y el conjunto debe pasar por la fotocompuerta con la velocidad pedida.
 * Eje x positivo hacia la derecha; velocidades con signo.
 */
import { formatNumber } from './format';

export interface AirTrackConfig {
  /** Masas de los carritos (kg). A entra por la izquierda; B, por la derecha. */
  mA: number;
  mB: number;
  /** Velocidad inicial de B con signo (m/s); negativa = hacia A. */
  vB: number;
  /** Velocidad pedida para el conjunto (m/s, positiva = hacia la fotocompuerta). */
  target: number;
  /** Tolerancia relativa en la velocidad del conjunto (0,02 = 2 %). */
  tolerance: number;
  /** Largo útil del riel (m), largo de cada carrito (m). */
  track: number;
  glider: number;
  /** Posición inicial de la cola de A y separación inicial entre los carritos (m). */
  xA0: number;
  gap: number;
  /** Posición de la fotocompuerta (m). */
  gate: number;
  successText: string;
}

export interface CollisionOutcome {
  hit: boolean;
  detail: string;
  /** Velocidad de A que se probó y velocidad del conjunto después del choque (m/s). */
  vA: number;
  vf: number;
  /** Instante del choque (s) y posición de la cola de A en ese instante (m). */
  tHit: number;
  xHit: number;
  /** Instante en que termina la animación (s). */
  tEnd: number;
  /** Instante en que el frente del conjunto cruza la fotocompuerta (s), o null. */
  tGate: number | null;
  /** Cantidades de movimiento (kg·m/s) y energías cinéticas (J) de cada carrito. */
  before: { pA: number; pB: number; kA: number; kB: number };
  after: { pA: number; pB: number; kA: number; kB: number };
}

/** Tiempo máximo que se anima el conjunto después del choque (s). */
const AFTER_MAX = 3;
/** Holgura con los topes de los extremos del riel (m). */
const STOP_GAP = 0.02;

/** Velocidad común después del choque perfectamente inelástico. */
export function pairVelocity(vA: number, cfg: AirTrackConfig): number {
  return (cfg.mA * vA + cfg.mB * cfg.vB) / (cfg.mA + cfg.mB);
}

/** Solución exacta: velocidad con que hay que lanzar A. */
export function exactLaunchSpeed(cfg: AirTrackConfig): number {
  return ((cfg.mA + cfg.mB) * cfg.target - cfg.mB * cfg.vB) / cfg.mA;
}

/** Posición de la cola de A en el instante t (m); B va pegado delante después del choque. */
export function tailA(o: CollisionOutcome, cfg: AirTrackConfig, t: number): number {
  return t <= o.tHit ? cfg.xA0 + o.vA * t : o.xHit + o.vf * (t - o.tHit);
}

/** Posición de la cola de B en el instante t (m). */
export function tailB(o: CollisionOutcome, cfg: AirTrackConfig, t: number): number {
  return t <= o.tHit ? cfg.xA0 + cfg.glider + cfg.gap + cfg.vB * t : tailA(o, cfg, t) + cfg.glider;
}

export function evaluateCollision(vA: number, cfg: AirTrackConfig): CollisionOutcome {
  const { mA, mB, vB, glider } = cfg;
  const vf = pairVelocity(vA, cfg);
  // Se encuentran cuando el frente de A alcanza la cola de B.
  const tHit = cfg.gap / (vA - vB);
  const xHit = cfg.xA0 + vA * tHit;
  const front = xHit + 2 * glider;

  let after = 1;
  let tGate: number | null = null;
  if (vf > 1e-6) {
    after = Math.min(AFTER_MAX, (cfg.track - STOP_GAP - front) / vf);
    const dGate = cfg.gate - front;
    if (dGate >= 0 && dGate / vf <= after) tGate = tHit + dGate / vf;
  } else if (vf < -1e-6) {
    after = Math.min(AFTER_MAX, (xHit - STOP_GAP) / -vf);
  }

  const k = (m: number, v: number) => 0.5 * m * v * v;
  const before = { pA: mA * vA, pB: mB * vB, kA: k(mA, vA), kB: k(mB, vB) };
  const afterState = { pA: mA * vf, pB: mB * vf, kA: k(mA, vf), kB: k(mB, vf) };

  const target = cfg.target;
  const diff = vf - target;
  const hit = vf > 0 && Math.abs(diff) <= cfg.tolerance * target;
  const v3 = (x: number) => `${formatNumber(Math.abs(x), 3)} m/s`;
  let detail: string;
  if (Math.abs(vf) < 5e-4) detail = 'el conjunto quedó en reposo y no llegó a la fotocompuerta';
  else if (vf < 0) detail = `el conjunto salió hacia la izquierda a ${v3(vf)}, no hacia la fotocompuerta`;
  else if (hit) detail = `el conjunto salió a ${v3(vf)}, dentro del margen`;
  else detail = `el conjunto salió a ${v3(vf)}: ${v3(diff)} más ${diff > 0 ? 'rápido' : 'lento'} de lo pedido`;

  return { hit, detail, vA, vf, tHit, xHit, tEnd: tHit + Math.max(0, after), tGate, before, after: afterState };
}
