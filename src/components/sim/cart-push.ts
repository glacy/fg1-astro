/**
 * Reglas del reto del carrito (semana 6), sin DOM: se pueden probar con Node.
 *
 * Un carrito de masa m parte del reposo empujado por una fuerza horizontal
 * constante F; mientras se mueve, la fricción le opone una fuerza constante f.
 * Debe llegar a la caja, a una distancia d, exactamente a los T segundos
 * (con un margen de ± tolerance segundos). Posiciones: frente del carrito,
 * x = 0 al partir y x = d en la línea de la caja.
 */
import { formatNumber, formatValue } from './format';

export interface CartPushConfig {
  /** Masa del carrito con las compras (kg). */
  mass: number;
  /** Fricción mientras se mueve (N). */
  friction: number;
  /** Distancia hasta la caja (m). */
  distance: number;
  /** Instante en que debe llegar (s). */
  time: number;
  /** Margen de llegada (s). */
  tolerance: number;
  g: number;
  successText: string;
}

export interface CartPushOutcome {
  hit: boolean;
  detail: string;
  /** Aceleración del carrito (m/s²); 0 si no arranca. */
  a: number;
  /** Instante de llegada a la caja (s); Infinity si no arranca. */
  tArrive: number;
  /** Fin de la animación (s): la llegada, o antes si tarda demasiado. */
  tEnd: number;
  /** tArrive − time (s): positivo si llega tarde. */
  late: number;
}

/** Cuánto tiempo extra se anima, como máximo, después del instante pedido (s). */
export const EXTRA_TIME = 3;

const fmt = (x: number) => formatNumber(x);

/** Aceleración con empuje F: (F − f)/m, o 0 si el empuje no vence a la fricción. */
export function cartAcceleration(F: number, cfg: CartPushConfig): number {
  return F > cfg.friction ? (F - cfg.friction) / cfg.mass : 0;
}

export const cartPosition = (a: number, t: number) => 0.5 * a * t * t;

/** Empuje exacto: d = ½·a·T² ⇒ a = 2d/T², y F − f = m·a ⇒ F = m·2d/T² + f. */
export function exactPush(cfg: CartPushConfig): number {
  return (cfg.mass * 2 * cfg.distance) / cfg.time ** 2 + cfg.friction;
}

export function evaluatePush(F: number, cfg: CartPushConfig): CartPushOutcome {
  const a = cartAcceleration(F, cfg);
  const cap = cfg.time + EXTRA_TIME;
  if (a <= 0) {
    return {
      hit: false,
      a: 0,
      tArrive: Infinity,
      tEnd: 1,
      late: Infinity,
      detail: `con ${formatValue(F)} N no se vence la fricción de ${formatValue(cfg.friction)} N: el carrito ni siquiera arranca`,
    };
  }
  const tArrive = Math.sqrt((2 * cfg.distance) / a);
  const late = tArrive - cfg.time;
  const tEnd = Math.min(tArrive, cap);
  const hit = Math.abs(late) <= cfg.tolerance;
  const at = `a los ${fmt(tArrive)} s`;
  const detail = hit
    ? `llegó a la caja ${at}, justo a tiempo`
    : late < 0
      ? `llegó a la caja ${fmt(-late)} s antes de tiempo (${at})`
      : tArrive <= cap
        ? `llegó a la caja ${fmt(late)} s tarde (${at})`
        : `iba tan lento que llegaría a la caja ${fmt(late)} s tarde (${at})`;
  return { hit, detail, a, tArrive, tEnd, late };
}
