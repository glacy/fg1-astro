/**
 * Base de los retos: el estudiante calcula, escribe su respuesta y la prueba;
 * la escena anima el intento y dice si acertó y, si no, por cuánto falló.
 *
 * La base maneja todo lo común (lectura de valores con coma o punto decimal,
 * validación, intentos, registro, mensajes, estrellas, soluciones múltiples,
 * reinicio y redimensionado). Cada reto extiende `ChallengeBase` e implementa
 * los ganchos de la escena. El marcado común lo genera `ChallengeFrame.astro`.
 * Ver README.md.
 */
import { formatValue, parseDecimal, withUnit } from './format';

export interface Outcome {
  hit: boolean;
  /** Frase breve en minúscula y sin punto final, p. ej. "se quedó corto por 0,19 m". */
  detail: string;
}

export type Values = Record<string, number>;

export interface Attempt<O extends Outcome = Outcome> {
  n: number;
  values: Values;
  outcome: O;
}

interface InputSpec {
  el: HTMLInputElement;
  key: string;
  min: number;
  max: number;
  unit: string;
  name: string;
  symbol: string;
}

/** 3 estrellas sin fallar; 2 con hasta dos fallos; 1 con más. */
export function starsFor(attempts: number, needed: number): 1 | 2 | 3 {
  const misses = attempts - needed;
  return misses <= 0 ? 3 : misses <= 2 ? 2 : 1;
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export abstract class ChallengeBase<C = unknown, O extends Outcome = Outcome> extends HTMLElement {
  /** Configuración de la escena (prop `config` de ChallengeFrame). */
  protected config!: C;
  /** Intentos hechos, en orden (los usa la escena para dibujar rastros). */
  protected attempts: Attempt<O>[] = [];
  /** Sustantivo para "hay otro ___ que también funciona" en retos con varias soluciones. */
  protected solutionNoun = 'valor';

  #shell?: {
    stage: HTMLElement;
    inputs: InputSpec[];
    controls: (HTMLInputElement | HTMLButtonElement)[];
    verdict: HTMLElement;
    log: HTMLOListElement;
    attempts: HTMLElement;
    stars: HTMLElement;
  };
  #found: Values[] = [];
  #done = false;
  #busy = false;
  #raf = 0;
  #width = 0;
  #resize?: ResizeObserver;

  // ── Ganchos de la escena ─────────────────────────────────────────────

  /** Busca los elementos propios de la escena. Se llama una vez, antes del primer `layout`. */
  protected abstract setup(): void;

  /** (Re)dibuja la escena para el ancho dado en px: al inicio, al cambiar el ancho y al reiniciar. */
  protected abstract layout(width: number): void;

  /** Decide si los valores aciertan. Sin DOM: conviene delegar en un módulo .ts probado con Node. */
  protected abstract evaluate(values: Values): O;

  /** Anima el intento (normalmente con `this.runTimeline`) y llama a `done()` al terminar. */
  protected abstract play(values: Values, outcome: O, done: () => void): void;

  /** Respuesta en vivo mientras se escribe; recibe solo los valores válidos. */
  protected preview(_values: Partial<Values>): void {}

  /** Se llama con el intento ya registrado en `this.attempts` (p. ej. para dibujar su rastro). */
  protected afterAttempt(_attempt: Attempt<O>): void {}

  /** Limpia el estado propio de la escena al reiniciar (después se llama a `layout`). */
  protected onRestart(): void {}

  /** Dos aciertos son la misma solución si todos sus valores difieren menos de un 2 %. */
  protected sameSolution(a: Values, b: Values): boolean {
    return Object.keys(a).every((k) => Math.abs(a[k] - b[k]) <= 0.02 * Math.max(Math.abs(a[k]), Math.abs(b[k]), 1e-9));
  }

  // ── Ayudas para las escenas ──────────────────────────────────────────

  /** Ancho actual del escenario (px). */
  protected get stageWidth(): number {
    return this.#width;
  }

  /**
   * Llama a `frame(t)` con t de 0 a `duration` segundos simulados y luego a `done()`.
   * `speed` es la razón tiempo simulado / tiempo real. Con "reducir movimiento"
   * salta directamente al final.
   */
  protected runTimeline(duration: number, frame: (t: number) => void, done: () => void, speed = 1) {
    cancelAnimationFrame(this.#raf);
    if (!(duration > 0) || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      frame(Math.max(0, duration || 0));
      done();
      return;
    }
    const start = performance.now();
    const step = (now: number) => {
      // El timestamp del primer cuadro puede ser anterior a `start`: nunca t < 0.
      const t = Math.min(Math.max(0, ((now - start) / 1000) * speed), duration);
      frame(t);
      if (t < duration) this.#raf = requestAnimationFrame(step);
      else done();
    };
    this.#raf = requestAnimationFrame(step);
  }

  /** Valores válidos escritos en este momento (para vistas previas). */
  protected currentValues(): Partial<Values> {
    const out: Partial<Values> = {};
    for (const i of this.#shell?.inputs ?? []) {
      const v = parseDecimal(i.el.value);
      if (v >= i.min && v <= i.max) out[i.key] = v;
    }
    return out;
  }

  // ── Ciclo de vida ────────────────────────────────────────────────────

  connectedCallback() {
    if (!this.#shell) this.#init();
    this.#resize?.observe(this.#shell!.stage);
  }

  disconnectedCallback() {
    cancelAnimationFrame(this.#raf);
    this.#setBusy(false);
    this.#resize?.disconnect();
  }

  #init() {
    this.config = JSON.parse(this.dataset.config ?? '{}');
    const q = <T extends Element>(sel: string) => this.querySelector<T>(sel)!;
    const inputs = [...this.querySelectorAll<HTMLInputElement>('input[data-input]')].map((el) => ({
      el,
      key: el.dataset.input!,
      min: Number(el.dataset.min),
      max: Number(el.dataset.max),
      unit: el.dataset.unit ?? '',
      name: el.dataset.name ?? el.dataset.input!,
      symbol: el.dataset.symbol ?? el.dataset.input!,
    }));
    const launch = q<HTMLButtonElement>('[data-action="launch"]');
    const restart = q<HTMLButtonElement>('[data-action="restart"]');
    this.#shell = {
      stage: q<HTMLElement>('.psim-stage'),
      inputs,
      controls: [...inputs.map((i) => i.el), launch, restart],
      verdict: q<HTMLElement>('.chal-verdict'),
      log: q<HTMLOListElement>('.chal-log'),
      attempts: q<HTMLElement>('[data-attempts]'),
      stars: q<HTMLElement>('[data-stars]'),
    };

    q<HTMLFormElement>('.chal-form').addEventListener('submit', (e) => {
      e.preventDefault();
      this.#launch();
    });
    restart.addEventListener('click', () => this.#restart());
    for (const i of inputs) {
      i.el.addEventListener('input', () => {
        i.el.removeAttribute('aria-invalid');
        this.preview(this.currentValues());
      });
    }

    this.setup();
    this.#resize = new ResizeObserver(() => this.#relayout(false));
    this.#relayout(true);
  }

  #relayout(force: boolean) {
    const w = Math.round(this.#shell!.stage.clientWidth);
    if (!w || (!force && w === this.#width)) return;
    this.#width = w;
    this.layout(w);
    this.preview(this.currentValues());
  }

  // ── Intentos ─────────────────────────────────────────────────────────

  #readValues(): Values | null {
    const values: Values = {};
    for (const i of this.#shell!.inputs) {
      const v = parseDecimal(i.el.value);
      if (!(v >= i.min && v <= i.max)) {
        i.el.setAttribute('aria-invalid', 'true');
        i.el.focus();
        const range = `${withUnit(formatValue(i.min), i.unit)} y ${withUnit(formatValue(i.max), i.unit)}`;
        this.#setVerdict('error', `Escribe ${i.name}: un número entre ${range}.`);
        return null;
      }
      values[i.key] = v;
    }
    return values;
  }

  #setVerdict(state: 'idle' | 'busy' | 'hit' | 'miss' | 'done' | 'error', text: string) {
    const v = this.#shell!.verdict;
    v.dataset.state = state;
    v.textContent = text;
  }

  #setBusy(busy: boolean) {
    this.#busy = busy;
    for (const c of this.#shell?.controls ?? []) c.disabled = busy;
  }

  #launch() {
    if (this.#busy) return;
    const values = this.#readValues();
    if (!values) return;
    const outcome = this.evaluate(values);
    this.#setBusy(true);
    this.#setVerdict('busy', '⏳ Probando tu respuesta…');
    this.play(values, outcome, () => {
      this.#setBusy(false);
      this.#record({ n: this.attempts.length + 1, values, outcome });
    });
  }

  #record(attempt: Attempt<O>) {
    const shell = this.#shell!;
    const { values, outcome } = attempt;
    this.attempts.push(attempt);
    this.afterAttempt(attempt);

    const isNew = outcome.hit && !this.#found.some((f) => this.sameSolution(f, values));
    if (isNew && !this.#done) this.#found.push(values);

    const li = document.createElement('li');
    li.className = outcome.hit ? 'is-hit' : 'is-miss';
    const given = shell.inputs.map((i) => `${i.symbol} = ${withUnit(formatValue(values[i.key]), i.unit)}`).join(', ');
    li.textContent = `${given} → ${outcome.detail} ${outcome.hit ? '✓' : '✗'}`;
    shell.log.append(li);
    shell.attempts.textContent = String(this.attempts.length);

    const success = this.dataset.success || '¡Acertaste!';
    const needed = Number(this.dataset.solutions) || 1;
    if (!outcome.hit) {
      this.#setVerdict('miss', `✗ ${capitalize(outcome.detail)}. Revisa tu cálculo e inténtalo otra vez.`);
    } else if (this.#done) {
      this.#setVerdict('done', `${success} (El reto ya estaba superado.)`);
    } else if (this.#found.length >= needed) {
      this.#done = true;
      const n = this.attempts.length;
      const stars = starsFor(n, needed);
      shell.stars.textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars);
      shell.stars.setAttribute('aria-label', `${stars} de 3 estrellas`);
      shell.stars.hidden = false;
      const all = needed > 1 ? ` Encontraste las ${needed} soluciones.` : '';
      this.#setVerdict('done', `${success}${all} Reto superado en ${n} ${n === 1 ? 'intento' : 'intentos'}.`);
    } else if (!isNew) {
      this.#setVerdict('hit', `${success} Pero esa solución ya la tenías: busca la otra.`);
    } else {
      this.#setVerdict(
        'hit',
        `${success} Llevas ${this.#found.length} de ${needed} soluciones: hay otro ${this.solutionNoun} que también funciona.`,
      );
    }
  }

  #restart() {
    const shell = this.#shell!;
    cancelAnimationFrame(this.#raf);
    this.#setBusy(false);
    this.attempts = [];
    this.#found = [];
    this.#done = false;
    shell.log.replaceChildren();
    shell.attempts.textContent = '0';
    shell.stars.hidden = true;
    for (const i of shell.inputs) {
      i.el.value = '';
      i.el.removeAttribute('aria-invalid');
    }
    this.#setVerdict('idle', shell.verdict.dataset.intro ?? '');
    this.onRestart();
    this.#relayout(true);
  }
}
