/**
 * Reglas del reto "La puerta pesada" (semana 2; sin DOM: se prueban con Node).
 *
 * Puerta vista desde arriba con la bisagra en el origen y la puerta cerrada a lo
 * largo de +x. Se empuja en r⃗ = (r, 0) con una fuerza que forma un ángulo θ con
 * la puerta, F⃗ = F (cos θ, sen θ), así que
 *
 *   τ = (r⃗ × F⃗)_z = r F sen θ.
 *
 * El cierrapuertas no deja que la puerta se mueva si τ < τ₀. Si τ supera a τ₀
 * en más de `gentle` (fracción, p. ej. 0,02 = 2 %), la puerta se abre de golpe.
 */
import { formatNumber } from './format';

export interface DoorConfig {
  /** Distancia de la bisagra al punto donde se empuja (m). */
  r: number;
  /** Ángulo entre la fuerza y la puerta (grados). */
  angle: number;
  /** Torque mínimo para que la puerta empiece a abrirse (N·m). */
  tau0: number;
  /** Exceso relativo máximo sobre τ₀ para que se abra suavemente (p. ej. 0,02). */
  gentle: number;
  /** Ancho de la puerta, solo para dibujarla (m). */
  width: number;
}

export type DoorResult = 'stuck' | 'smooth' | 'slam';

export interface DoorOutcome {
  hit: boolean;
  detail: string;
  result: DoorResult;
  /** Torque aplicado (N·m). */
  tau: number;
  /** Exceso relativo (τ − τ₀)/τ₀; negativo si no alcanzó. */
  excess: number;
}

/**
 * τ₀ se da con 3 cifras significativas: una diferencia menor que 0,1 % se
 * considera igual (así, escribir F con 4 cifras no "deja corta" la respuesta).
 */
const SLACK = 1e-3;

export function torque(force: number, cfg: DoorConfig): number {
  return cfg.r * force * Math.sin((cfg.angle * Math.PI) / 180);
}

export function evaluateDoor(force: number, cfg: DoorConfig): DoorOutcome {
  const tau = torque(force, cfg);
  const excess = (tau - cfg.tau0) / cfg.tau0;
  const diff = formatNumber(Math.abs(tau - cfg.tau0));
  if (excess < -SLACK) {
    return { hit: false, result: 'stuck', tau, excess, detail: `la puerta no se movió: le faltaron ${diff} N·m` };
  }
  if (excess > cfg.gentle) {
    const pct = formatNumber(100 * excess, 1);
    return { hit: false, result: 'slam', tau, excess, detail: `portazo: sobraron ${diff} N·m (${pct} % más de lo necesario)` };
  }
  // τ con 3 cifras, como τ₀: un τ apenas por debajo (dentro de la holgura) no debe leerse "menor que τ₀".
  return { hit: true, result: 'smooth', tau, excess, detail: `se abrió suavemente con τ = ${formatNumber(tau, 1)} N·m` };
}

/** Fuerza mínima exacta: F = τ₀ / (r sen θ). */
export function minimumForce(cfg: DoorConfig): number {
  return cfg.tau0 / (cfg.r * Math.sin((cfg.angle * Math.PI) / 180));
}
