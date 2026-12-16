/**
 * Reglas del reto «Subirse al carrusel» (semana 16). Sin DOM: se prueban con Node.
 *
 * Un carrusel (disco uniforme, I = ½MR²) gira sin fricción con velocidad angular ω₀.
 * Una niña de masa m corre en línea recta, tangente al borde y en el mismo sentido en
 * que se mueve el borde, con rapidez v, y salta al borde. Respecto al eje, su momento
 * angular es m v R (constante mientras corre en línea recta). Sin torca externa sobre el eje:
 *
 *   I ω₀ + m v R = (I + m R²) ω_f.
 *
 * Acierta si ω_f queda a menos de `tolerance` (fracción) de la velocidad angular objetivo.
 */
import { formatNumber } from './format';

export interface CarouselConfig {
  /** Masa (kg) y radio (m) del carrusel. */
  M: number;
  R: number;
  /** Masa de la niña (kg). */
  m: number;
  /** Velocidad angular inicial y objetivo (rad/s). */
  omega0: number;
  omegaTarget: number;
  /** Tolerancia relativa en la velocidad angular final (p. ej. 0,02). */
  tolerance: number;
  successText: string;
}

export interface Momenta {
  /** Momento de inercia del carrusel y del conjunto con la niña en el borde (kg·m²). */
  I: number;
  If: number;
  /** Momento angular del carrusel y de la niña antes del salto (kg·m²/s). */
  Ldisk: number;
  Lkid: number;
  /** Velocidad angular después del salto (rad/s). */
  omegaF: number;
}

export function momenta(cfg: CarouselConfig, v: number): Momenta {
  const I = 0.5 * cfg.M * cfg.R * cfg.R;
  const If = I + cfg.m * cfg.R * cfg.R;
  const Ldisk = I * cfg.omega0;
  const Lkid = cfg.m * v * cfg.R;
  return { I, If, Ldisk, Lkid, omegaF: (Ldisk + Lkid) / If };
}

/** Rapidez exacta: v = [(I + mR²) ω_f − I ω₀] / (m R). */
export function requiredSpeed(cfg: CarouselConfig): number {
  const { I, If } = momenta(cfg, 0);
  return (If * cfg.omegaTarget - I * cfg.omega0) / (cfg.m * cfg.R);
}

export interface JumpOutcome extends Momenta {
  hit: boolean;
  detail: string;
}

export function evaluateJump(v: number, cfg: CarouselConfig): JumpOutcome {
  const p = momenta(cfg, v);
  const dw = p.omegaF - cfg.omegaTarget;
  const hit = Math.abs(dw) <= cfg.tolerance * cfg.omegaTarget;
  const w = formatNumber(p.omegaF, 3);
  const diff = formatNumber(Math.abs(dw), 3);
  const detail = hit
    ? Math.abs(dw) < 0.0005
      ? `el carrusel quedó girando justo a ${w} rad/s`
      : `el carrusel quedó girando a ${w} rad/s, a ${diff} rad/s del objetivo`
    : `el carrusel quedó girando a ${w} rad/s: ${diff} rad/s más ${dw < 0 ? 'lento' : 'rápido'} que el objetivo`;
  return { ...p, hit, detail };
}
