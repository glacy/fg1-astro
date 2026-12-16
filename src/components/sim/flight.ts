/**
 * Reglas del reto "Rumbo al aeropuerto" (semana 1; sin DOM: se prueban con Node).
 *
 * Mapa visto desde arriba: x hacia el este y y hacia el norte (km), salida en el
 * origen y aeropuerto en (0, distance). El avión vuela con rumbo θ al oeste del
 * norte y rapidez `airspeed` respecto al aire; el viento lo arrastra hacia el
 * este con `wind`. Respecto al suelo:
 *
 *   v⃗_suelo = v⃗_aire + v⃗_viento = (wind − airspeed·sen θ, airspeed·cos θ)
 *
 * El intento se juzga cuando el avión llega a la latitud del aeropuerto
 * (y = distance): acierta si en ese momento está a menos de `tolerance` de él.
 */
import { formatNumber } from './format';

export interface FlightConfig {
  /** Rapidez del avión respecto al aire (km/h). */
  airspeed: number;
  /** Velocidad del viento hacia el este (km/h); negativa si sopla hacia el oeste. */
  wind: number;
  /** Distancia de la salida al aeropuerto, que está justo al norte (km). */
  distance: number;
  /** Semiancho de la zona de llegada, medido en dirección este-oeste (km). */
  tolerance: number;
}

export interface FlightOutcome {
  hit: boolean;
  detail: string;
  /** Velocidad respecto al suelo (km/h). */
  ground: { vx: number; vy: number };
  /** Tiempo hasta la latitud del aeropuerto (h); Infinity si nunca llega. */
  tArrive: number;
  /** Posición este-oeste al llegar a esa latitud (km, positiva al este del aeropuerto). */
  offset: number;
}

const DEG = Math.PI / 180;

/** Velocidad respecto al suelo (km/h) con rumbo `headingDeg` al oeste del norte. */
export function groundVelocity(headingDeg: number, cfg: FlightConfig) {
  const h = headingDeg * DEG;
  return { vx: cfg.wind - cfg.airspeed * Math.sin(h), vy: cfg.airspeed * Math.cos(h) };
}

/** Velocidad respecto al aire (km/h): hacia donde apunta la nariz del avión. */
export function airVelocity(headingDeg: number, cfg: FlightConfig) {
  const h = headingDeg * DEG;
  return { vx: -cfg.airspeed * Math.sin(h), vy: cfg.airspeed * Math.cos(h) };
}

export function evaluateFlight(headingDeg: number, cfg: FlightConfig): FlightOutcome {
  const ground = groundVelocity(headingDeg, cfg);
  if (ground.vy <= 1e-9) {
    return { hit: false, detail: 'nunca llegó a la latitud del aeropuerto', ground, tArrive: Infinity, offset: NaN };
  }
  const tArrive = cfg.distance / ground.vy;
  const offset = ground.vx * tArrive;
  const miss = Math.abs(offset);
  const hit = miss <= cfg.tolerance;
  const fmt = formatNumber(miss);
  return {
    hit,
    ground,
    tArrive,
    offset,
    detail: hit
      ? `llegó a ${fmt} km del aeropuerto`
      : `pasó ${fmt} km al ${offset > 0 ? 'este' : 'oeste'} del aeropuerto`,
  };
}

/** Rumbo exacto (grados al oeste del norte) para que v⃗_suelo apunte al norte: sen θ = v_viento / v_aire. */
export function exactHeading(cfg: FlightConfig): number {
  return Math.asin(cfg.wind / cfg.airspeed) / DEG;
}
