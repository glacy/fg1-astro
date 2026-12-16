/**
 * Reglas del reto del tobogán (semana 7), sin DOM: se pueden probar con Node.
 *
 * Un trineo parte del reposo en lo alto de una rampa recta de longitud L inclinada
 * θ y baja con fricción cinética μk. A lo largo de la rampa:
 *   a = g (sen θ − μk cos θ),   v² = 2 a L.
 * Si μk ≥ tan θ la fricción alcanza a equilibrar la componente del peso y el
 * trineo no arranca. La masa se cancela: no hace falta.
 */
import { formatNumber } from './format';

export interface TobogganConfig {
  /** Inclinación de la rampa (grados). */
  angle: number;
  /** Longitud de la rampa (m). */
  length: number;
  /** Rapidez segura al llegar abajo (m/s). */
  target: number;
  /** Margen admitido para esa rapidez (m/s). */
  tolerance: number;
  g: number;
  successText: string;
}

export interface TobogganOutcome {
  hit: boolean;
  detail: string;
  /** Si el trineo arranca (μk < tan θ). */
  slides: boolean;
  /** Aceleración a lo largo de la rampa (m/s²); 0 si no arranca. */
  a: number;
  /** Tiempo hasta llegar abajo (s); 0 si no arranca. */
  tEnd: number;
  /** Rapidez al llegar abajo (m/s); 0 si no arranca. */
  vEnd: number;
}

const DEG = Math.PI / 180;
const fmt = (x: number) => formatNumber(x);

export function slideAcceleration(mu: number, cfg: TobogganConfig): number {
  const th = cfg.angle * DEG;
  return cfg.g * (Math.sin(th) - mu * Math.cos(th));
}

/** Coeficiente exacto: v² = 2 g L (sen θ − μk cos θ) ⇒ μk = (sen θ − v²/(2gL)) / cos θ. */
export function exactFriction(cfg: TobogganConfig): number {
  const th = cfg.angle * DEG;
  return (Math.sin(th) - (cfg.target * cfg.target) / (2 * cfg.g * cfg.length)) / Math.cos(th);
}

export function evaluateSlide(mu: number, cfg: TobogganConfig): TobogganOutcome {
  const a = slideAcceleration(mu, cfg);
  if (a <= 1e-12) {
    const tan = Math.tan(cfg.angle * DEG);
    return {
      hit: false,
      slides: false,
      a: 0,
      tEnd: 0,
      vEnd: 0,
      detail: `con μk ≥ tan ${formatNumber(cfg.angle, 0)}° ≈ ${formatNumber(tan, 3)} la fricción alcanza a equilibrar a mg sen θ: el trineo ni siquiera arranca`,
    };
  }
  const vEnd = Math.sqrt(2 * a * cfg.length);
  const tEnd = vEnd / a;
  const dv = vEnd - cfg.target;
  const hit = Math.abs(dv) <= cfg.tolerance;
  const v = `llegó abajo a ${fmt(vEnd)} m/s`;
  const detail = hit
    ? `${v}, a ${fmt(Math.abs(dv))} m/s de la rapidez segura`
    : dv > 0
      ? `${v}: ${fmt(dv)} m/s más rápido de lo seguro`
      : `${v}: ${fmt(-dv)} m/s más lento de lo pedido`;
  return { hit, detail, slides: true, a, tEnd, vEnd };
}
