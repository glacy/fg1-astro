/**
 * Reglas del reto "la polea con masa" (semana 13). Sin DOM: se prueba con Node.
 *
 * Un carrito de masa m₁ sobre una mesa sin fricción está atado, por una cuerda que pasa
 * por una polea (disco uniforme, I = k·M·R² con k = ½) sin resbalar, a una caja de
 * masa m₂ que cuelga a una altura h del piso. Se suelta desde el reposo. Conservación
 * de la energía, con ω = v/R:
 *   m₂ g s = ½ (m₁ + m₂) v² + ½ I ω² = ½ (m₁ + m₂ + k M) v²   (s = distancia que bajó).
 */
import { formatNumber } from './format';

export interface PulleyConfig {
  /** Masa del carrito sobre la mesa (kg). */
  m1: number;
  /** Masa (kg) y radio (m) de la polea; I = k M R². */
  M: number;
  R: number;
  k: number;
  /** Altura inicial de la base de la caja sobre el piso (m). */
  h: number;
  g: number;
  /** Rapidez pedida al llegar al piso (m/s) y tolerancia relativa (0,02 = 2 %). */
  target: number;
  tolerance: number;
  /** Cámara lenta: tiempo simulado / tiempo real. */
  speed: number;
  successText: string;
}

export interface PulleyOutcome {
  hit: boolean;
  detail: string;
  /** Masa de la caja que se probó (kg). */
  m2: number;
  /** Aceleración del sistema (m/s²), tiempo de caída (s) y rapidez al llegar al piso (m/s). */
  a: number;
  tFall: number;
  vLand: number;
}

export interface EnergySplit {
  /** Energía potencial de la caja respecto al piso (J). */
  U: number;
  /** Energía cinética de traslación (carrito + caja) y de rotación (polea) (J). */
  Ktr: number;
  Krot: number;
}

/** Inercia efectiva: la polea "pesa" k·M en la energía cinética (I/R² = k M). */
function inertia(m2: number, cfg: PulleyConfig): number {
  return cfg.m1 + m2 + cfg.k * cfg.M;
}

/** Rapidez con que la caja llega al piso. */
export function landingSpeed(m2: number, cfg: PulleyConfig): number {
  return Math.sqrt((2 * m2 * cfg.g * cfg.h) / inertia(m2, cfg));
}

/** Solución exacta: masa de la caja para llegar al piso con la rapidez pedida. */
export function exactHangingMass(cfg: PulleyConfig): number {
  const v2 = cfg.target * cfg.target;
  return ((cfg.m1 + cfg.k * cfg.M) * v2) / (2 * cfg.g * cfg.h - v2);
}

/** Estado a los t segundos de soltar: distancia recorrida s (m), rapidez v (m/s) y energías. */
export function stateAt(o: PulleyOutcome, cfg: PulleyConfig, t: number) {
  const tt = Math.min(Math.max(t, 0), o.tFall);
  const s = 0.5 * o.a * tt * tt;
  const v = o.a * tt;
  const energy: EnergySplit = {
    U: o.m2 * cfg.g * (cfg.h - s),
    Ktr: 0.5 * (cfg.m1 + o.m2) * v * v,
    Krot: 0.5 * cfg.k * cfg.M * v * v,
  };
  return { s, v, omega: v / cfg.R, energy };
}

export function evaluatePulley(m2: number, cfg: PulleyConfig): PulleyOutcome {
  const a = (m2 * cfg.g) / inertia(m2, cfg);
  const tFall = Math.sqrt((2 * cfg.h) / a);
  const vLand = landingSpeed(m2, cfg);
  const diff = vLand - cfg.target;
  const hit = Math.abs(diff) <= cfg.tolerance * cfg.target;
  const v3 = (x: number) => `${formatNumber(Math.abs(x), 3)} m/s`;
  const detail = hit
    ? `la caja llegó al piso a ${v3(vLand)}, dentro del margen`
    : `la caja llegó al piso a ${v3(vLand)}: ${v3(diff)} más ${diff > 0 ? 'rápida' : 'lenta'} de lo pedido`;
  return { hit, detail, m2, a, tFall, vLand };
}
