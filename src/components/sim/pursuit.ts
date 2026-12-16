/**
 * Reglas del reto de persecución (semana 4), sin DOM: se pueden probar con Node.
 *
 * En t = 0 un carro con velocidad constante pasa junto a una moto detenida y la
 * moto arranca con aceleración constante `a`. Ambos parten de x = 0 (posición del
 * frente de cada vehículo). El reto: que la moto vaya a la par del carro justo
 * cuando este pasa por el pórtico del peaje, en x = distance.
 */
import { formatNumber } from './format';

export interface PursuitConfig {
  /** Velocidad constante del carro (m/s). */
  vCar: number;
  /** La misma velocidad tal como la da el enunciado (km/h), solo para mostrarla. */
  vCarKmh: number;
  /** Distancia del punto de partida al pórtico del peaje (m). */
  distance: number;
  /** Máxima distancia entre los frentes de ambos vehículos para contar "a la par" (m). */
  tolerance: number;
  successText: string;
}

export interface PursuitOutcome {
  hit: boolean;
  detail: string;
  /** Instante en que el carro pasa por el pórtico: fin de la animación (s). */
  tEnd: number;
  /** Posición del frente de la moto en ese instante (m). */
  xMoto: number;
  /** xMoto − distance: positivo si la moto va adelante del carro (m). */
  gap: number;
}

const fmt = (x: number) => formatNumber(x);

export const carPosition = (cfg: PursuitConfig, t: number) => cfg.vCar * t;
export const motoPosition = (a: number, t: number) => 0.5 * a * t * t;
export const motoSpeed = (a: number, t: number) => a * t;

/** Instante en que el carro llega al pórtico (s). */
export const tollTime = (cfg: PursuitConfig) => cfg.distance / cfg.vCar;

/** Aceleración exacta para que ambos lleguen juntos al pórtico: ½·a·t² = d con t = d/v ⇒ a = 2v²/d. */
export function exactAcceleration(cfg: PursuitConfig): number {
  return (2 * cfg.vCar * cfg.vCar) / cfg.distance;
}

export function evaluatePursuit(a: number, cfg: PursuitConfig): PursuitOutcome {
  const tEnd = tollTime(cfg);
  const xMoto = motoPosition(a, tEnd);
  const gap = xMoto - cfg.distance;
  const hit = Math.abs(gap) <= cfg.tolerance;
  const detail = hit
    ? `pasaron juntos bajo el pórtico, con solo ${fmt(Math.abs(gap))} m entre los frentes`
    : gap < 0
      ? `la moto se quedó ${fmt(-gap)} m detrás del carro en el pórtico`
      : `la moto se adelantó: iba ${fmt(gap)} m delante del carro en el pórtico`;
  return { hit, detail, tEnd, xMoto, gap };
}
