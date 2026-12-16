/**
 * Reglas del reto "La parada exacta" (semana 3; sin DOM: se prueban con Node).
 *
 * El bus parte del reposo en x = 0, acelera uniformemente hasta `vmax` en `t1`,
 * mantiene esa velocidad durante `tc` (la incógnita) y frena uniformemente hasta
 * detenerse en `t2`. Su gráfica v–t es un trapecio; el área bajo ella es la
 * distancia recorrida:
 *
 *   Δx = vmax (t1/2 + tc + t2/2).
 *
 * La posición x es la de la puerta delantera; acierta si se detiene a menos de
 * `tolerance` de la parada (x = distance).
 */
import { formatNumber } from './format';

export interface BusConfig {
  /** Velocidad de crucero (m/s). */
  vmax: number;
  /** Duración de la aceleración desde el reposo (s). */
  t1: number;
  /** Duración del frenado hasta el reposo (s). */
  t2: number;
  /** Distancia hasta la parada (m). */
  distance: number;
  /** Distancia máxima entre la puerta y la parada para contar como acierto (m). */
  tolerance: number;
}

export interface BusState {
  x: number;
  v: number;
  a: number;
}

export interface BusOutcome {
  hit: boolean;
  detail: string;
  /** Duración total del viaje (s). */
  tTotal: number;
  /** Posición final de la puerta (m). */
  xStop: number;
  /** xStop − distance (m): positivo si se pasó. */
  error: number;
}

/** Estado del bus en el instante t para una duración de crucero tc. */
export function busState(t: number, tc: number, cfg: BusConfig): BusState {
  const { vmax: v, t1, t2 } = cfg;
  const a1 = v / t1;
  const a2 = -v / t2;
  const tb = t1 + tc;
  if (t <= 0) return { x: 0, v: 0, a: a1 };
  if (t < t1) return { x: 0.5 * a1 * t * t, v: a1 * t, a: a1 };
  const x1 = 0.5 * v * t1;
  if (t < tb) return { x: x1 + v * (t - t1), v, a: 0 };
  const xb = x1 + v * tc;
  const s = Math.min(t - tb, t2);
  const a = t - tb < t2 ? a2 : 0;
  return { x: xb + v * s + 0.5 * a2 * s * s, v: v + a2 * s, a };
}

export function stopPosition(tc: number, cfg: BusConfig): number {
  return cfg.vmax * (cfg.t1 / 2 + tc + cfg.t2 / 2);
}

export function evaluateBus(tc: number, cfg: BusConfig): BusOutcome {
  const xStop = stopPosition(tc, cfg);
  const error = xStop - cfg.distance;
  const miss = Math.abs(error);
  const hit = miss <= cfg.tolerance;
  const fmt = formatNumber(miss);
  return {
    hit,
    tTotal: cfg.t1 + tc + cfg.t2,
    xStop,
    error,
    detail: hit
      ? `la puerta quedó a ${fmt} m de la parada`
      : error > 0
        ? `se pasó de la parada por ${fmt} m`
        : `se detuvo ${fmt} m antes de la parada`,
  };
}

/** Duración exacta del tramo a velocidad constante: tc = D/vmax − (t1 + t2)/2. */
export function exactCruise(cfg: BusConfig): number {
  return cfg.distance / cfg.vmax - (cfg.t1 + cfg.t2) / 2;
}
