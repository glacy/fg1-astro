/**
 * Reglas del reto «Empate en la rodadura» (semana 14). Sin DOM: se prueban con Node.
 *
 * Dos cuerpos parten del reposo y ruedan sin deslizar por rampas distintas. Con la
 * condición de rodadura v_cm = ωR, la conservación de la energía da
 *
 *   M g h = ½ M v² + ½ I_cm (v/R)²   ⇒   v² = 2 g h / (1 + k),   k = I_cm / (M R²),
 *
 * así que la rapidez al pie depende solo de la altura y de la forma (no del ángulo,
 * la masa ni el radio). En cada rampa la aceleración es constante, a = g sen θ / (1 + k).
 * El primer cuerpo sale de una altura conocida; el segundo, de la altura h₂ que
 * escribe el estudiante. Hay empate si las rapideces al pie difieren menos que `tolerance`.
 */
import { formatNumber } from './format';

export type Shape = 'sphere' | 'disk' | 'hoop';

export const SHAPES: Record<Shape, { k: number; name: string; feminine: boolean }> = {
  sphere: { k: 2 / 5, name: 'esfera', feminine: true },
  disk: { k: 1 / 2, name: 'disco', feminine: false },
  hoop: { k: 1, name: 'aro', feminine: false },
};

export interface Lane {
  shape: Shape;
  /** Inclinación de la rampa (grados). */
  angle: number;
}

export interface RaceConfig {
  g: number;
  /** Cuerpo de la izquierda: sale de la altura conocida `h` (m). */
  first: Lane & { h: number };
  /** Cuerpo de la derecha: su altura de salida es la incógnita. */
  second: Lane;
  /** Alto de cada rampa (m), para dibujarlas. */
  ramp1: number;
  ramp2: number;
  /** Máxima diferencia de rapideces al pie para declarar empate (m/s). */
  tolerance: number;
  successText: string;
}

/** Bajada de un cuerpo desde la altura `h`: aceleración, recorrido sobre la rampa, duración y rapidez final. */
export interface Run {
  h: number;
  /** Aceleración del centro de masa a lo largo de la rampa (m/s²). */
  a: number;
  /** Distancia recorrida sobre la rampa (m). */
  s: number;
  /** Tiempo hasta el pie de la rampa (s). */
  t: number;
  /** Rapidez del centro de masa al pie (m/s). */
  v: number;
}

/** Diferencias pequeñas con 3 decimales, para que no se confundan con la tolerancia. */
const fmtDiff = (x: number) => formatNumber(x, Math.abs(x) < 0.1 ? 3 : 2);
const rad = (deg: number) => (deg * Math.PI) / 180;

export function rollingSpeed(h: number, shape: Shape, g: number): number {
  return Math.sqrt((2 * g * Math.max(0, h)) / (1 + SHAPES[shape].k));
}

export function runFrom(lane: Lane, h: number, g: number): Run {
  const sin = Math.sin(rad(lane.angle));
  const a = (g * sin) / (1 + SHAPES[lane.shape].k);
  const s = Math.max(0, h) / sin;
  const v = rollingSpeed(h, lane.shape, g);
  return { h, a, s, t: v > 0 ? (2 * s) / v : 0, v };
}

/** Altura exacta desde la que debe soltarse el segundo cuerpo: h₂ = h₁ (1 + k₂) / (1 + k₁). */
export function tieHeight(cfg: RaceConfig): number {
  return (cfg.first.h * (1 + SHAPES[cfg.second.shape].k)) / (1 + SHAPES[cfg.first.shape].k);
}

export interface RaceOutcome {
  hit: boolean;
  detail: string;
  first: Run;
  second: Run;
  /** Rapidez del segundo menos la del primero, al pie (m/s). */
  dv: number;
}

function label(shape: Shape) {
  const s = SHAPES[shape];
  return `${s.feminine ? 'la' : 'el'} ${s.name}`;
}

export function evaluateRace(h2: number, cfg: RaceConfig): RaceOutcome {
  const first = runFrom(cfg.first, cfg.first.h, cfg.g);
  const second = runFrom(cfg.second, h2, cfg.g);
  const dv = second.v - first.v;
  const hit = Math.abs(dv) <= cfg.tolerance;
  const a = label(cfg.first.shape);
  const b = label(cfg.second.shape);
  const fem = SHAPES[cfg.second.shape].feminine;
  let detail: string;
  if (hit) {
    detail =
      Math.abs(dv) < 0.005
        ? `empate: ${b} llegó con la misma rapidez que ${a} (${formatNumber(second.v)} m/s)`
        : `empate: las rapideces al pie difieren en solo ${fmtDiff(Math.abs(dv))} m/s`;
  } else {
    const word = dv < 0 ? (fem ? 'lenta' : 'lento') : fem ? 'rápida' : 'rápido';
    detail = `${b} llegó ${fmtDiff(Math.abs(dv))} m/s más ${word} que ${a}`;
  }
  return { hit, detail, first, second, dv };
}
