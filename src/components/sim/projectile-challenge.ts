/**
 * Reglas de los retos de puntería (sin DOM: se pueden probar directamente con Node).
 *
 * Un tiro acierta si atraviesa el aro (cuando lo hay) y luego alcanza el objetivo:
 * - `hoop`: canasta; el balón debe bajar a la altura del aro con su centro a menos
 *   de `tolerance` del centro del aro. Detrás hay un tablero que detiene el balón.
 * - `ground`: zona en el suelo (y = 0) de semiancho `tolerance`.
 */
import { formatNumber, stateAt, summarize, type LaunchParams } from './projectile';

export interface HoopGoal {
  kind: 'hoop';
  /** Centro del aro (m). */
  x: number;
  y: number;
  /** Radio del aro, solo para dibujarlo (m). */
  radius: number;
  /** Distancia máxima entre el centro del balón y el del aro para contar como canasta (m). */
  tolerance: number;
  label?: string;
}

export interface GroundGoal {
  kind: 'ground';
  /** Centro de la zona objetivo (m). */
  x: number;
  /** Semiancho de la zona objetivo (m). */
  tolerance: number;
  label?: string;
  style?: 'flag' | 'net';
}

export type Goal = HoopGoal | GroundGoal;

/** Aro vertical que hay que atravesar antes de llegar al objetivo. */
export interface Ring {
  x: number;
  y: number;
  /** Semialtura útil del aro (m). */
  radius: number;
}

export interface ChallengeConfig {
  h0: number;
  g: number;
  /** Valor fijo, o `null` si es incógnita del reto. */
  v0: number | null;
  angle: number | null;
  goal: Goal;
  ring: Ring | null;
  /** Cuántas soluciones distintas hay que encontrar (p. ej. 2 ángulos). */
  solutions: number;
  /** Región visible (m). */
  view: { xMax: number; yMax: number };
  successText: string;
}

export interface ShotOutcome {
  hit: boolean;
  /** Instante en que termina la animación: suelo, tablero o dentro de la canasta. */
  tEnd: number;
  /** Punto que decidió el resultado, para marcarlo en el dibujo (m). */
  mark: { x: number; y: number };
  /** Explicación breve, en minúscula, para el registro y el mensaje. */
  detail: string;
}

const fmt = (x: number) => formatNumber(x);

/** Tablero y poste de la canasta, como una pared vertical detrás del aro. */
export function backboard(goal: HoopGoal) {
  return { x: goal.x + goal.radius + 0.15, top: goal.y + 0.9 };
}

export function evaluateShot(p: LaunchParams, cfg: ChallengeConfig): ShotOutcome {
  const s = summarize(p);
  const vx = s.v0x;
  const crossTime = (x: number) => (vx > 1e-9 ? x / vx : Infinity);

  if (cfg.ring) {
    const r = cfg.ring;
    const t = crossTime(r.x);
    if (t > s.tFlight) {
      return {
        hit: false,
        tEnd: s.tFlight,
        mark: { x: s.range, y: 0 },
        detail: `no llegó al aro: cayó en x = ${fmt(s.range)} m`,
      };
    }
    const dy = stateAt(p, t).y - r.y;
    if (Math.abs(dy) > r.radius) {
      return {
        hit: false,
        tEnd: s.tFlight,
        mark: { x: r.x, y: r.y + dy },
        detail: `pasó ${fmt(Math.abs(dy))} m ${dy < 0 ? 'por debajo' : 'por encima'} del centro del aro`,
      };
    }
  }

  const goal = cfg.goal;
  if (goal.kind === 'ground') {
    const dx = s.range - goal.x;
    const hit = Math.abs(dx) <= goal.tolerance;
    return {
      hit,
      tEnd: s.tFlight,
      mark: { x: s.range, y: 0 },
      detail: hit
        ? `cayó a ${fmt(Math.abs(dx))} m del centro del objetivo`
        : `cayó ${fmt(Math.abs(dx))} m ${dx < 0 ? 'antes' : 'después'} del centro del objetivo`,
    };
  }

  // Canasta.
  const board = backboard(goal);
  const tBoard = crossTime(board.x);
  const hitsBoard = tBoard < s.tFlight && stateAt(p, tBoard).y <= board.top;
  const tStop = hitsBoard ? tBoard : s.tFlight;
  const stopMark = hitsBoard ? { x: board.x, y: stateAt(p, tBoard).y } : { x: s.range, y: 0 };

  const disc = s.v0y * s.v0y - 2 * cfg.g * (goal.y - cfg.h0);
  if (disc < 0) {
    return {
      hit: false,
      tEnd: tStop,
      mark: { x: s.xApex, y: s.yMax },
      detail: `no alcanzó la altura del aro: subió solo hasta y = ${fmt(s.yMax)} m`,
    };
  }
  const tDown = (s.v0y + Math.sqrt(disc)) / cfg.g;
  const dx = vx * tDown - goal.x;
  if (Math.abs(dx) <= goal.tolerance) {
    return { hit: true, tEnd: tDown, mark: { x: goal.x + dx, y: goal.y }, detail: `entró a ${fmt(Math.abs(dx))} m del centro del aro` };
  }
  // La distancia se mide donde el balón baja a la altura del aro.
  if (dx < 0) {
    return {
      hit: false,
      tEnd: tStop,
      mark: { x: goal.x + dx, y: goal.y },
      detail: `se quedó corto por ${fmt(-dx)} m`,
    };
  }
  return {
    hit: false,
    tEnd: tStop,
    mark: hitsBoard ? stopMark : { x: goal.x + dx, y: goal.y },
    detail: `se pasó por ${fmt(dx)} m${hitsBoard ? ' y golpeó el tablero' : ''}`,
  };
}

/** Dos aciertos cuentan como la misma solución si sus parámetros casi coinciden. */
export function isSameSolution(a: LaunchParams, b: LaunchParams): boolean {
  return Math.abs(a.angleDeg - b.angleDeg) < 5 && Math.abs(a.v0 - b.v0) < 1;
}
