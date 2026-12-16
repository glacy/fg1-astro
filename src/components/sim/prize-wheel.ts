/**
 * Reglas del reto "la ruleta de premios" (semana 12). Sin DOM: se prueba con Node.
 *
 * La ruleta gira con rapidez angular ω₀ cuando se activa un freno que la desacelera
 * con aceleración angular constante de magnitud α. Gira hasta detenerse:
 *   ω = ω₀ − α t,   θ = ω₀ t − ½ α t²,   θ_final = ω₀² / (2α).
 * La flecha es fija; el centro del premio debe quedar bajo ella después de girar
 * exactamente `turns` vueltas más `offsetDeg` grados.
 */
import { formatNumber } from './format';

export interface WheelConfig {
  /** Rapidez angular inicial (rad/s). */
  omega0: number;
  /** Vueltas completas antes de llegar al premio, y ángulo inicial de la flecha al premio (°). */
  turns: number;
  offsetDeg: number;
  /** Cantidad de sectores iguales e índice del sector del premio (0 = bajo la flecha al inicio). */
  sectors: number;
  prize: number;
  /** Tolerancia (°): media anchura del sector del premio. */
  toleranceDeg: number;
  /** Etiquetas (emoji) de los sectores. */
  labels: string[];
  /** Tiempo real máximo de la animación (s); si el frenado dura más, se acelera. */
  maxRealTime: number;
  successText: string;
}

export interface WheelOutcome {
  hit: boolean;
  detail: string;
  /** Aceleración angular probada (rad/s², magnitud). */
  alpha: number;
  /** Duración del frenado (s) y ángulo total girado (rad). */
  tStop: number;
  thetaStop: number;
  /** Ángulo girado menos el pedido (°): negativo = se detuvo antes. */
  missDeg: number;
  /** Índice del sector que quedó bajo la flecha. */
  landed: number;
}

const DEG = Math.PI / 180;

/** Ángulo que hay que girar hasta dejar el premio bajo la flecha (rad). */
export function requiredAngle(cfg: WheelConfig): number {
  return (360 * cfg.turns + cfg.offsetDeg) * DEG;
}

/** Solución exacta: magnitud de la aceleración angular del freno (rad/s²). */
export function exactDeceleration(cfg: WheelConfig): number {
  return (cfg.omega0 * cfg.omega0) / (2 * requiredAngle(cfg));
}

export function angleAt(cfg: WheelConfig, alpha: number, t: number): number {
  const tt = Math.min(t, cfg.omega0 / alpha);
  return cfg.omega0 * tt - 0.5 * alpha * tt * tt;
}

export function omegaAt(cfg: WheelConfig, alpha: number, t: number): number {
  return Math.max(0, cfg.omega0 - alpha * t);
}

/** Sector bajo la flecha cuando la ruleta ha girado `theta` rad (giro antihorario). */
export function sectorAt(cfg: WheelConfig, theta: number): number {
  const width = 360 / cfg.sectors;
  return ((Math.round(theta / DEG / width) % cfg.sectors) + cfg.sectors) % cfg.sectors;
}

function turnsText(x: number): string {
  const n = Math.round(x);
  return Math.abs(x - n) < 0.05 ? `${n} ${n === 1 ? 'vuelta' : 'vueltas'}` : `${formatNumber(x, 1)} vueltas`;
}

export function evaluateWheel(alpha: number, cfg: WheelConfig): WheelOutcome {
  const tStop = cfg.omega0 / alpha;
  const thetaStop = (cfg.omega0 * cfg.omega0) / (2 * alpha);
  const missDeg = (thetaStop - requiredAngle(cfg)) / DEG;
  const landed = sectorAt(cfg, thetaStop);
  const tol = cfg.toleranceDeg;
  // Dónde quedó el centro del premio respecto a la flecha, en (−180°, 180°].
  const wrapped = missDeg - 360 * Math.round(missDeg / 360);

  const hit = Math.abs(missDeg) <= tol;
  const deg = (x: number) => `${formatNumber(Math.abs(x), 0)}°`;
  let detail: string;
  if (hit) {
    detail = Math.abs(missDeg) < 0.5 ? 'se detuvo justo en el centro del premio' : `se detuvo a ${deg(missDeg)} del centro del premio`;
  } else if (Math.abs(wrapped) <= tol) {
    const n = Math.round(Math.abs(missDeg) / 360);
    detail = `se detuvo en el premio, pero con ${n} ${n === 1 ? 'vuelta' : 'vueltas'} de ${missDeg < 0 ? 'menos' : 'más'}`;
  } else if (Math.abs(missDeg) < 360) {
    detail = missDeg < 0 ? `se detuvo ${deg(missDeg)} antes del centro del premio` : `se pasó ${deg(missDeg)} del centro del premio`;
  } else {
    const turns = turnsText(Math.abs(missDeg) / 360);
    detail = missDeg < 0 ? `se detuvo ${turns} antes del centro del premio` : `se pasó ${turns} del centro del premio`;
  }
  return { hit, detail, alpha, tStop, thetaStop, missDeg, landed };
}
