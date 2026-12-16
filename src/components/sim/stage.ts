/**
 * Utilidades de dibujo SVG compartidas por los simuladores (solo en el cliente).
 *
 * `Stage` mantiene la transformación mundo (m) → pantalla (px) con escala 1:1
 * (1 m en x mide lo mismo que 1 m en y, así los ángulos se ven reales) y el
 * suelo (y = 0) en el borde inferior del área de dibujo.
 */
import { formatNumber, niceStep, stateAt, type LaunchParams } from './projectile';

const SVG_NS = 'http://www.w3.org/2000/svg';
const EPS = 1e-9;

export type Attrs = Record<string, string | number>;

export function svgEl<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Attrs, text?: string): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag);
  setAttrs(el, attrs);
  if (text !== undefined) el.textContent = text;
  return el;
}

export function setAttrs(el: Element, attrs: Attrs) {
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
}

export function show(el: SVGElement | HTMLElement, visible: boolean) {
  el.style.display = visible ? '' : 'none';
}

/** Flecha de (x1, y1) a (x2, y2) en px dentro de un <g> con <line> y <polygon>; se oculta si es muy corta. */
export function setArrow(g: SVGGElement, x1: number, y1: number, x2: number, y2: number) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 6) {
    show(g, false);
    return;
  }
  show(g, true);
  const ux = dx / len;
  const uy = dy / len;
  const head = Math.min(9, len * 0.5);
  const half = head * 0.55;
  const bx = x2 - ux * head;
  const by = y2 - uy * head;
  setAttrs(g.querySelector('line')!, { x1, y1, x2: bx, y2: by });
  g.querySelector('polygon')!.setAttribute(
    'points',
    `${x2},${y2} ${bx - uy * half},${by + ux * half} ${bx + uy * half},${by - ux * half}`,
  );
}

export class Stage {
  readonly pad = { l: 46, r: 14, t: 14, b: 38 };
  width = 0;
  height = 0;
  scale = 1;
  xLo = 0;
  yBase = 0;

  get plotW() {
    return this.width - this.pad.l - this.pad.r;
  }

  get plotH() {
    return this.height - this.pad.t - this.pad.b;
  }

  X = (x: number) => this.pad.l + (x - this.xLo) * this.scale;
  Y = (y: number) => this.yBase - y * this.scale;

  /** Ajusta el SVG a `width` × `height` px y la escala para que [xLo, xHi] × [0, yHi] quepa completo. */
  fit(svg: SVGSVGElement, width: number, height: number, xLo: number, xHi: number, yHi: number) {
    this.width = width;
    this.height = height;
    this.xLo = xLo;
    setAttrs(svg, { viewBox: `0 0 ${width} ${height}`, width, height });
    this.scale = Math.min(this.plotW / (xHi - xLo), this.plotH / yHi);
    this.yBase = this.pad.t + this.plotH;
  }

  /** Cuadrícula (mismo paso en ambos ejes, ~70 px), marcas, suelo y títulos de ejes. */
  drawGrid(g: SVGGElement) {
    const { pad, width: w, height: h, scale: s } = this;
    const step = niceStep(70 / s);
    const decimals = Math.max(0, -Math.floor(Math.log10(step) + EPS));
    const xEnd = this.xLo + this.plotW / s;
    const yEnd = this.plotH / s;
    const right = w - pad.r;
    const nodes: SVGElement[] = [];
    for (let i = Math.ceil(this.xLo / step - EPS); i * step <= xEnd + EPS; i++) {
      const px = this.X(i * step);
      nodes.push(svgEl('line', { class: 'psim-gridline', x1: px, y1: pad.t, x2: px, y2: this.yBase }));
      nodes.push(
        svgEl(
          'text',
          { class: 'psim-tick', x: px, y: this.yBase + 16, 'text-anchor': px > right - 12 ? 'end' : 'middle' },
          formatNumber(i * step, decimals),
        ),
      );
    }
    for (let i = 1; i * step <= yEnd + EPS; i++) {
      const py = this.Y(i * step);
      nodes.push(svgEl('line', { class: 'psim-gridline', x1: pad.l, y1: py, x2: right, y2: py }));
      nodes.push(svgEl('text', { class: 'psim-tick', x: pad.l - 6, y: py + 4, 'text-anchor': 'end' }, formatNumber(i * step, decimals)));
    }
    const midY = pad.t + this.plotH / 2;
    nodes.push(
      svgEl('line', { class: 'psim-axis', x1: pad.l, y1: pad.t, x2: pad.l, y2: this.yBase }),
      svgEl('line', { class: 'psim-ground', x1: pad.l, y1: this.yBase, x2: right, y2: this.yBase }),
      svgEl('text', { class: 'psim-axis-title', x: right, y: h - 4, 'text-anchor': 'end' }, 'x (m)'),
      svgEl('text', { class: 'psim-axis-title', x: 12, y: midY, 'text-anchor': 'middle', transform: `rotate(-90 12 ${midY})` }, 'y (m)'),
    );
    g.replaceChildren(...nodes);
  }

  /** Arco de parábola exacto entre t0 y t1 como Bézier cuadrática. */
  arcPath(p: LaunchParams, t0: number, t1: number): string {
    const a = stateAt(p, t0);
    const b = stateAt(p, t1);
    const half = (t1 - t0) / 2;
    const { X, Y } = this;
    return `M${X(a.x)} ${Y(a.y)} Q${X(a.x + a.vx * half)} ${Y(a.y + a.vy * half)} ${X(b.x)} ${Y(b.y)}`;
  }
}
