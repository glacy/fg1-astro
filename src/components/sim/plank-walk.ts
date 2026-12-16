/**
 * Reglas del reto «¿Hasta dónde camina Throcky?» (semana 15). Sin DOM: se prueban con Node.
 *
 * Una tabla uniforme (masa M, largo L) descansa sobre dos caballetes separados D,
 * equidistantes del centro. Una persona de masa m camina desde el centro hacia la
 * derecha hasta detenerse a la distancia x del centro. Origen en el centro de la
 * tabla, +x a la derecha; A es el caballete izquierdo (x = −D/2) y B el derecho (x = +D/2).
 *
 * Equilibrio (torcas respecto a A y suma vertical):
 *   N_B = Mg/2 + mg (x + D/2)/D,   N_A = Mg/2 − mg (x − D/2)/D.
 * La tabla está a punto de volcar sobre B cuando N_A = 0:
 *   x* = (D/2)(1 + M/m).
 *
 * El reto acierta si la persona se detiene entre `earlyTol` antes y `lateTol` después
 * de x* (con menos de `lateTol`, todavía puede echarse hacia atrás). Más allá, la
 * tabla vuelca: gira alrededor del caballete B hasta que su extremo toca el suelo.
 */
import { formatNumber } from './format';

export interface PlankConfig {
  g: number;
  /** Masa (kg) y largo (m) de la tabla. */
  M: number;
  L: number;
  /** Separación entre caballetes (m). */
  D: number;
  /** Masa de la persona (kg). */
  m: number;
  /** Alto de los caballetes (m) y grosor de la tabla (m). */
  sawhorseH: number;
  thickness: number;
  /** Altura del centro de gravedad de la persona sobre la tabla (m), para el vuelco. */
  personCg: number;
  /** Margen antes y después del punto crítico que cuenta como acierto (m). */
  earlyTol: number;
  lateTol: number;
  /** Rapidez al caminar (m/s). */
  walkSpeed: number;
  name: string;
  successText: string;
}

const fmt = (x: number) => formatNumber(x);

/** Distancia máxima desde el centro antes del vuelco; si la tabla nunca vuelca, el extremo. */
export function criticalDistance(cfg: PlankConfig): number {
  return Math.min(cfg.L / 2, (cfg.D / 2) * (1 + cfg.M / cfg.m));
}

/** Normales de los caballetes (N) con la persona en x, suponiendo la tabla en equilibrio (N_A puede salir negativa). */
export function normals(cfg: PlankConfig, x: number): { nA: number; nB: number } {
  const { g, M, m, D } = cfg;
  const nB = (M * g) / 2 + (m * g * (x + D / 2)) / D;
  return { nA: (M + m) * g - nB, nB };
}

export type WalkKind = 'limit' | 'safe' | 'tip';

export interface WalkOutcome {
  hit: boolean;
  detail: string;
  kind: WalkKind;
  /** Punto crítico x* (m). */
  xc: number;
}

export function evaluateWalk(x: number, cfg: PlankConfig): WalkOutcome {
  const xc = criticalDistance(cfg);
  const d = x - xc;
  if (d > cfg.lateTol) {
    return { hit: false, kind: 'tip', xc, detail: `la tabla volcó: ${cfg.name} se pasó ${fmt(d)} m del punto crítico` };
  }
  if (d < -cfg.earlyTol) {
    return { hit: false, kind: 'safe', xc, detail: `seguro, pero ${cfg.name} aún puede avanzar ${fmt(-d)} m` };
  }
  const nA = Math.max(0, normals(cfg, x).nA);
  const where = Math.abs(d) < 0.005 ? 'justo en el punto crítico' : `a ${fmt(Math.abs(d))} m del punto crítico`;
  const push = nA < 0.5 ? 'ya no empuja' : `empuja apenas ${formatNumber(nA, 0)} N`;
  return { hit: true, kind: 'limit', xc, detail: `al límite: se detuvo ${where} y el caballete izquierdo ${push}` };
}

/** Estado de la escena: posición de la persona sobre la tabla (m desde el centro) e inclinación (rad, horaria). */
export interface WalkSample {
  x: number;
  phi: number;
}

export interface WalkTimeline {
  dt: number;
  samples: WalkSample[];
  /** Instante en que empieza el vuelco (s), o null. */
  tTip: number | null;
}

/** Ángulo en el que el extremo derecho de la tabla toca el suelo al girar sobre el caballete B. */
export function landingAngle(cfg: PlankConfig): number {
  const arm = cfg.L / 2 - cfg.D / 2;
  return arm > cfg.sawhorseH ? Math.asin(cfg.sawhorseH / arm) : Math.PI / 4;
}

/**
 * Animación del intento, muestreada cada `dt`: la persona camina hasta x; si se pasa del
 * margen, la tabla empieza a girar sobre el caballete B (la persona sigue avanzando hasta x)
 * hasta que el extremo toca el suelo. Dinámica de cuerpo rígido respecto a B:
 *   I_B φ'' = g [ m (u cos φ + h sen φ) − M (D/2) cos φ ],   u = x − D/2,
 * con I_B = M (L²/12 + D²/4) + m (u² + h²) y h la altura del centro de gravedad de la persona.
 */
export function walkTimeline(x: number, cfg: PlankConfig, dt = 1 / 120): WalkTimeline {
  const { g, M, m, D, L, walkSpeed: v } = cfg;
  const outcome = evaluateWalk(x, cfg);
  const samples: WalkSample[] = [];
  const tWalk = x / v;
  const hold = (s: WalkSample, seconds: number) => {
    for (let i = 0; i < Math.round(seconds / dt); i++) samples.push({ ...s });
  };

  if (outcome.kind !== 'tip') {
    for (let t = 0; t < tWalk; t += dt) samples.push({ x: v * t, phi: 0 });
    samples.push({ x, phi: 0 });
    if (outcome.hit) {
      // Tambaleo pequeño: está al límite.
      const amp = (0.8 * Math.PI) / 180;
      for (let t = dt; t < 1; t += dt) samples.push({ x, phi: amp * Math.max(0, Math.sin(2 * Math.PI * 2.5 * t)) * Math.exp(-t / 0.3) });
      samples.push({ x, phi: 0 });
    } else {
      hold({ x, phi: 0 }, 0.2);
    }
    return { dt, samples, tTip: null };
  }

  const xTip = outcome.xc + cfg.lateTol;
  const phiEnd = landingAngle(cfg);
  const h = cfg.personCg;
  let t = 0;
  let pos = 0;
  let phi = 0;
  let omega = 0;
  let tTip: number | null = null;
  // Tope de seguridad: 20 s simulados.
  while (t < 20) {
    samples.push({ x: pos, phi });
    t += dt;
    pos = Math.min(x, v * t);
    if (tTip === null) {
      if (pos < xTip) continue;
      tTip = t;
    }
    const u = pos - D / 2;
    const torque = g * (m * (u * Math.cos(phi) + h * Math.sin(phi)) - M * (D / 2) * Math.cos(phi));
    const inertia = M * ((L * L) / 12 + (D * D) / 4) + m * (u * u + h * h);
    omega += (Math.max(torque, 0) / inertia) * dt;
    phi += omega * dt;
    if (phi >= phiEnd) {
      phi = phiEnd;
      break;
    }
  }
  samples.push({ x: pos, phi });
  hold({ x: pos, phi }, 0.3);
  return { dt, samples, tTip };
}
