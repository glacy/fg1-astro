/**
 * Reglas del reto del lanzador de pinball (sin DOM: se pueden probar directamente con Node).
 *
 * Un resorte horizontal de constante κ, comprimido Δx, lanza una bola de masa m por
 * una pista sin fricción: un tramo horizontal, una curva de un cuarto de círculo y un
 * tubo vertical. La bola se trata como partícula (su centro) y las alturas se miden
 * desde el nivel del tramo horizontal (U_g = 0 ahí). Sin fricción, la bola sube hasta
 * H = ½κΔx² / (mg), sin importar la forma de la pista. La copa está al lado del tubo,
 * con el centro de su abertura a la altura h: la bola entra si se detiene frente a ella,
 * es decir, si |H − h| ≤ tol.
 *
 * Coordenadas del mundo (m): extremo del resorte sin deformar en x = 0, y = 0. El tramo
 * horizontal va de x = 0 a x = lane; la curva tiene centro (lane, r) y termina vertical en
 * (lane + r, r); el tubo sube por x = lane + r hasta y = top, donde tiene un tope.
 */
import { formatNumber } from './format';

export interface PinballConfig {
  /** Constante del resorte (N/m). */
  k: number;
  /** Masa de la bola (kg). */
  m: number;
  g: number;
  /** Altura del centro de la abertura de la copa (m). */
  h: number;
  /** Distancia máxima entre el punto más alto de la bola y el centro de la abertura (m). */
  tol: number;
  /** Largo del tramo horizontal (m). */
  lane: number;
  /** Radio de la curva (m). */
  r: number;
  /** Altura del tope del tubo (m). */
  top: number;
  /** Largo del resorte sin deformar (m), solo para dibujarlo. */
  spring: number;
  /** Región visible (m). */
  view: { xMin: number; xMax: number; yMax: number };
  successText: string;
}

export type PinballKind = 'hit' | 'short' | 'over';

export interface PinballOutcome {
  hit: boolean;
  kind: PinballKind;
  detail: string;
  /** Altura máxima que alcanzaría la bola, ½κΔx²/(mg) (m), aunque el tope la detenga antes. */
  H: number;
  /** ¿Choca con el tope del tubo? */
  capped: boolean;
}

export interface BallState {
  t: number;
  /** Posición a lo largo de la pista (m); negativa mientras el resorte empuja. */
  s: number;
  /** Velocidad a lo largo de la pista (m/s). */
  v: number;
}

/** Compresión exacta (m) para que la bola se detenga justo frente a la copa: ½κΔx² = mgh. */
export function compressionFor(cfg: Pick<PinballConfig, 'k' | 'm' | 'g' | 'h'>): number {
  return Math.sqrt((2 * cfg.m * cfg.g * cfg.h) / cfg.k);
}

/** Altura máxima (m) que alcanza la bola lanzada con una compresión dx (m). */
export function apexHeight(dx: number, cfg: Pick<PinballConfig, 'k' | 'm' | 'g'>): number {
  return (0.5 * cfg.k * dx * dx) / (cfg.m * cfg.g);
}

/** Distancia legible: centímetros con un decimal, o metros si pasa de 1 m. */
function dist(d: number): string {
  return d < 1 ? `${formatNumber(d * 100, 1)} cm` : `${formatNumber(d, 2)} m`;
}

export function evaluatePinball(dx: number, cfg: PinballConfig): PinballOutcome {
  const H = apexHeight(dx, cfg);
  const capped = H > cfg.top;
  // Se decide con la diferencia redondeada a milímetros, la misma que se muestra.
  const dh = Math.round((H - cfg.h) * 1000) / 1000;
  if (Math.abs(dh) <= cfg.tol + 1e-9) {
    const where = dh === 0 ? 'justo frente al centro de la copa' : `a ${dist(Math.abs(dh))} del centro de la copa`;
    return { hit: true, kind: 'hit', H, capped, detail: `la bola se detuvo ${where}` };
  }
  if (dh < 0) {
    return { hit: false, kind: 'short', H, capped, detail: `la bola se detuvo ${dist(-dh)} por debajo de la copa` };
  }
  return {
    hit: false,
    kind: 'over',
    H,
    capped,
    detail: capped
      ? `le sobró energía para subir ${dist(dh)} por encima de la copa: chocó con el tope del tubo`
      : `la bola subió ${dist(dh)} por encima de la copa y pasó de largo`,
  };
}

// ── Pista y movimiento ───────────────────────────────────────────────

/** Punto de la pista a una distancia s (m) del extremo del resorte, y seno de su pendiente. */
export function trackPoint(s: number, cfg: PinballConfig): { x: number; y: number; slope: number } {
  const { lane, r } = cfg;
  if (s <= lane) return { x: s, y: 0, slope: 0 };
  const arc = (Math.PI / 2) * r;
  if (s <= lane + arc) {
    const a = (s - lane) / r;
    return { x: lane + r * Math.sin(a), y: r - r * Math.cos(a), slope: Math.sin(a) };
  }
  return { x: lane + r, y: r + (s - lane - arc), slope: 1 };
}

/** Distancia a lo largo de la pista hasta el tope del tubo (m). */
function sTop(cfg: PinballConfig) {
  return cfg.lane + (Math.PI / 2) * cfg.r + (cfg.top - cfg.r);
}

/**
 * Integra el movimiento (RK4) desde que se suelta el resorte comprimido dx (m).
 * Termina en el punto más alto si la bola entra en la copa; si no, cuando vuelve
 * a la base de la curva de bajada (o a los 8 s, por seguridad).
 */
export function simulateLaunch(dx: number, cfg: PinballConfig, stopAtApex: boolean): BallState[] {
  const w2 = cfg.k / cfg.m;
  const acc = (s: number) => (s < 0 ? -w2 * s : 0) - cfg.g * trackPoint(s, cfg).slope;
  const dt = 2e-4;
  const top = sTop(cfg);
  let s = -dx;
  let v = 0;
  let t = 0;
  let climbed = false;
  const out: BallState[] = [{ t, s, v }];
  while (t < 8) {
    const k1v = acc(s);
    const k1s = v;
    const k2v = acc(s + (dt / 2) * k1s);
    const k2s = v + (dt / 2) * k1v;
    const k3v = acc(s + (dt / 2) * k2s);
    const k3s = v + (dt / 2) * k2v;
    const k4v = acc(s + dt * k3s);
    const k4s = v + dt * k3v;
    let s1 = s + (dt / 6) * (k1s + 2 * k2s + 2 * k3s + k4s);
    let v1 = v + (dt / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
    const bounced = s1 >= top && v1 > 0;
    if (bounced) {
      // Choque elástico con el tope del tubo.
      s1 = 2 * top - s1;
      v1 = -v1;
    }
    if (!bounced && v > 0 && v1 <= 0 && s > cfg.lane) {
      // Punto más alto: interpola el instante en que v = 0.
      const f = v / (v - v1);
      const apex = { t: t + f * dt, s: s + f * (s1 - s), v: 0 };
      if (stopAtApex) {
        out.push(apex);
        return out;
      }
    }
    t += dt;
    s = s1;
    v = v1;
    if (s > cfg.lane) climbed = true;
    out.push({ t, s, v });
    if (climbed && v < 0 && s <= cfg.lane) return out;
  }
  return out;
}

/** Estado interpolado en el instante t (s). */
export function stateAt(samples: BallState[], t: number): BallState {
  const last = samples[samples.length - 1];
  if (t >= last.t) return last;
  if (t <= 0) return samples[0];
  // Paso casi uniforme: estima el índice y corrige.
  let i = Math.min(samples.length - 2, Math.floor((t / last.t) * (samples.length - 1)));
  while (i > 0 && samples[i].t > t) i--;
  while (i < samples.length - 2 && samples[i + 1].t < t) i++;
  const a = samples[i];
  const b = samples[i + 1];
  const f = (t - a.t) / (b.t - a.t || 1);
  return { t, s: a.s + f * (b.s - a.s), v: a.v + f * (b.v - a.v) };
}

/** Energías (J) en un estado: elástica, cinética y gravitacional. */
export function energiesAt(st: BallState, cfg: PinballConfig) {
  const comp = Math.min(st.s, 0);
  return {
    Uel: 0.5 * cfg.k * comp * comp,
    K: 0.5 * cfg.m * st.v * st.v,
    Ug: cfg.m * cfg.g * trackPoint(Math.max(st.s, 0), cfg).y,
  };
}
