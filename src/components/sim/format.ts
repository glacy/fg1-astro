/**
 * Formato y lectura de números con coma decimal, como en el material del curso.
 * Sin DOM: se usa tanto al renderizar en el servidor como en el cliente.
 */

const formatters = new Map<string, Intl.NumberFormat>();

function formatter(min: number, max: number): Intl.NumberFormat {
  const key = `${min}-${max}`;
  let f = formatters.get(key);
  if (!f) {
    f = new Intl.NumberFormat('es-CR', { minimumFractionDigits: min, maximumFractionDigits: max, useGrouping: false });
    formatters.set(key, f);
  }
  return f;
}

/** Número con cantidad fija de decimales; nunca muestra "-0,00". */
export function formatNumber(x: number, decimals = 2): string {
  return formatter(decimals, decimals).format(Math.abs(x) < 0.5 * 10 ** -decimals ? 0 : x);
}

/** Ángulo sin decimales si es entero; si no, con uno. */
export function formatAngle(a: number): string {
  return formatNumber(a, Number.isInteger(a) ? 0 : 1);
}

/** Valor escrito por el estudiante: hasta 3 decimales, sin ceros sobrantes. */
export function formatValue(x: number): string {
  return formatter(0, 3).format(Math.abs(x) < 5e-4 ? 0 : x);
}

/** Valor con su unidad ("25°", "7,5 m/s"). */
export function withUnit(text: string, unit: string): string {
  if (!unit) return text;
  return unit === '°' ? `${text}°` : `${text} ${unit}`;
}

/** Acepta coma o punto decimal; devuelve NaN si el texto no es un número. */
export function parseDecimal(raw: string): number {
  const s = raw.trim().replace(',', '.');
  return /^[-+]?(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : NaN;
}
