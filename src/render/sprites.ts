/** 32×32 palette-indexed pixel sprites, built from small pixel-shape commands. */
import type { SlimeKind } from '../data/slimes';

export const S = 32;
type Grid = (string | null)[][];

class Pix {
  g: Grid = Array.from({ length: S }, () => Array<string | null>(S).fill(null));
  px(x: number, y: number, c: string) {
    x = Math.round(x); y = Math.round(y);
    if (x >= 0 && y >= 0 && x < S && y < S) this.g[y][x] = c;
    return this;
  }
  rect(x: number, y: number, w: number, h: number, c: string) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c);
    return this;
  }
  ellipse(cx: number, cy: number, rx: number, ry: number, c: string) {
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
      if (dx * dx + dy * dy <= 1) this.g[y][x] = c;
    }
    return this;
  }
  circle(cx: number, cy: number, r: number, c: string) { return this.ellipse(cx, cy, r, r, c); }
  line(x0: number, y0: number, x1: number, y1: number, c: string) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.px(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, c);
    return this;
  }
  /** Adds a 1px outline around every filled pixel. */
  outline(c: string) {
    const src = this.g.map((r) => [...r]);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      if (src[y][x]) continue;
      const n = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => src[y + dy]?.[x + dx]);
      if (n) this.g[y][x] = c;
    }
    return this;
  }
  /** Shades the lower-right half of pixels of colour `from` with `to`. */
  shade(cx: number, cy: number, r: number, from: string, to: string) {
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      if (this.g[y][x] === from && (x - cx) + (y - cy) > r * 0.55) this.g[y][x] = to;
    }
    return this;
  }
  canvas(): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = S; c.height = S;
    const ctx = c.getContext('2d')!;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const col = this.g[y][x];
      if (col) { ctx.fillStyle = col; ctx.fillRect(x, y, 1, 1); }
    }
    return c;
  }
}

const OUT = '#1a1423';
const SKIN = '#f2c79b';

// ---- warriors (top-down, facing right) ----
type WarriorLook = { cloak: string; dark: string; hood: string; accent: string; extra: (p: Pix) => void };
const LOOKS: Record<string, WarriorLook> = {
  nature: {
    cloak: '#3f9b3a', dark: '#256b2b', hood: '#5cc24f', accent: '#8b5a2b',
    extra: (p) => {
      p.line(22, 7, 26, 16, '#8b5a2b').line(26, 16, 22, 25, '#8b5a2b'); // bow
      p.line(22, 7, 22, 25, '#e9e2c9');
      p.line(17, 16, 27, 16, '#cfe86a').px(28, 16, '#cfe86a'); // thorn arrow
      p.px(12, 8, '#a7e36b').px(13, 7, '#a7e36b').px(11, 24, '#a7e36b');
    },
  },
  earth: {
    cloak: '#8a6a45', dark: '#5e4630', hood: '#a98a5c', accent: '#7c7f86',
    extra: (p) => {
      p.circle(22, 8, 4, '#868a93').circle(22, 24, 4, '#868a93'); // stone fists
      p.px(21, 7, '#b4b9c2').px(21, 23, '#b4b9c2').px(23, 9, '#5d6068').px(23, 25, '#5d6068');
      p.rect(9, 14, 2, 4, '#d58a3a');
    },
  },
  air: {
    cloak: '#cfe6f2', dark: '#94b9cc', hood: '#ffffff', accent: '#7fd6e8',
    extra: (p) => {
      for (let a = 0; a < 5; a++) { const t = a * 0.6; p.px(16 + Math.cos(t) * (12 - a), 16 + Math.sin(t) * (12 - a), '#7fd6e8'); }
      p.line(20, 6, 25, 5, '#7fd6e8').line(20, 26, 25, 27, '#7fd6e8').line(23, 12, 27, 11, '#bdf1fa');
    },
  },
  water: {
    cloak: '#2f6fc4', dark: '#1d4a8a', hood: '#4b93e6', accent: '#9be3ff',
    extra: (p) => {
      p.line(12, 24, 26, 10, '#7a5530'); // staff
      p.circle(27, 9, 3, '#6fd0ff').px(26, 8, '#e7fbff');
      p.px(9, 10, '#9be3ff').px(10, 22, '#9be3ff');
    },
  },
};

function warrior(kind: string, tier3: boolean): HTMLCanvasElement {
  const L = LOOKS[kind];
  const p = new Pix();
  p.ellipse(15, 16, 9, 12, L.cloak).shade(15, 16, 10, L.cloak, L.dark); // shoulders/cloak
  p.ellipse(9, 16, 3, 7, L.dark); // back of cloak
  L.extra(p);
  p.circle(16, 16, 6, L.hood); // hood
  p.ellipse(18, 16, 3, 4, SKIN); // face peeking forward
  p.px(19, 14, OUT).px(19, 18, OUT); // eyes
  if (tier3) { // crest/crown of power
    p.px(12, 12, '#ffd84a').px(12, 20, '#ffd84a').rect(11, 15, 2, 2, '#ffd84a').px(10, 16, '#fff3a6');
  }
  return p.outline(OUT).canvas();
}

// ---- slimes ----
const SLIME_COL: Record<SlimeKind, [string, string, string]> = {
  green: ['#6fd34b', '#3f9a2f', '#c9f7a8'],
  blue: ['#4aa3ff', '#2a62c9', '#c3e3ff'],
  purple: ['#a565e6', '#6c3aa8', '#e3c8ff'],
  orange: ['#ff9a3c', '#c8611c', '#ffd7a8'],
  yellow: ['#ffe14a', '#c9a512', '#fff6b0'],
  red: ['#ef4a4a', '#a82424', '#ffc2c2'],
  stone: ['#8c8f98', '#5c5f68', '#c4c7cf'],
  iron: ['#5b6b86', '#37445c', '#a9bad6'],
  crystal: ['#7fe3e0', '#2f9c9a', '#e3fffe'],
  golem: ['#b88a5a', '#7a5532', '#e6c9a0'],
  titan: ['#d0553f', '#8a2a1c', '#ffb59c'],
  colossus: ['#7a4fd0', '#43228f', '#d4baff'],
};

/** Body size multiplier per kind. Bosses are drawn big but stay inside the 32px cell. */
const SLIME_SIZE: Partial<Record<SlimeKind, number>> = {
  orange: 1.08, yellow: 1.05, red: 1.2, stone: 1.2, iron: 1.2, crystal: 1.25, golem: 1.4, titan: 1.5, colossus: 1.6,
};

function slime(kind: SlimeKind, frame: number): HTMLCanvasElement {
  const [c, d, h] = SLIME_COL[kind];
  const big = SLIME_SIZE[kind] ?? 1;
  const rx = Math.min(15, (frame ? 11 : 10) * big), ry = Math.min(14, (frame ? 8 : 9.5) * big);
  const cy = 18 + (frame ? 1 : 0);
  const p = new Pix();
  p.ellipse(16, cy, rx, ry, c).shade(16, cy, rx, c, d);
  p.ellipse(12, cy - ry * 0.45, 3, 2, h).px(19, cy - ry * 0.55, h);
  if (kind === 'stone') {
    p.line(10, cy - 3, 14, cy + 1, '#4a4d55').line(14, cy + 1, 13, cy + 5, '#4a4d55').line(19, cy - 5, 22, cy, '#4a4d55');
    p.px(16, cy + 3, '#a565e6').px(17, cy + 3, '#a565e6'); // purple peeking through
  }
  if (kind === 'iron') {
    // riveted plates
    for (const [x, y] of [[9, cy - 3], [22, cy - 3], [9, cy + 4], [22, cy + 4]]) p.px(x, y, '#d6e2f5');
    p.line(8, cy + 1, 24, cy + 1, '#2a3446');
    p.px(16, cy + 3, '#ff9a3c').px(17, cy + 3, '#ff9a3c'); // orange glow beneath
  }
  if (kind === 'crystal') {
    p.line(16, cy - ry, 13, cy - ry + 4, '#e3fffe').line(16, cy - ry, 19, cy - ry + 4, '#2f9c9a');
    p.line(9, cy + 4, 12, cy - 2, '#e3fffe').line(23, cy + 4, 20, cy - 2, '#2f9c9a');
  }
  if (kind === 'golem') {
    p.line(9, cy - 4, 14, cy - 1, '#5a3a20').line(14, cy - 1, 12, cy + 5, '#5a3a20').line(21, cy - 5, 23, cy + 2, '#5a3a20');
    p.rect(11, cy - ry + 1, 3, 2, '#7a5532').rect(18, cy - ry + 1, 3, 2, '#7a5532'); // rocky brow
  }
  if (kind === 'titan') {
    p.line(8, cy - ry + 2, 6, cy - ry - 1, '#f4e4c1').line(24, cy - ry + 2, 26, cy - ry - 1, '#f4e4c1'); // horns
    p.rect(10, cy + 4, 12, 2, '#5a1a10').px(12, cy + 4, '#ffffff').px(15, cy + 4, '#ffffff').px(18, cy + 4, '#ffffff').px(21, cy + 4, '#ffffff');
  }
  if (kind === 'colossus') {
    for (const x of [9, 13, 17, 21]) p.line(x, cy - ry + 1, x, cy - ry - 2, '#ffd84a'); // crown
    p.rect(9, cy - ry - 2, 15, 1, '#ffd84a');
    p.px(11, cy + 5, '#ff4a8a').px(21, cy + 5, '#4ae0ff');
  }
  const ey = kind === 'colossus' || kind === 'titan' ? cy - 3 : cy - 1;
  p.rect(13, ey, 2, 3, OUT).rect(18, ey, 2, 3, OUT).px(13, ey, '#ffffff').px(18, ey, '#ffffff');
  return p.outline(OUT).canvas();
}

// ---- tiles ----
const hash = (x: number, y: number, s: number) => {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

function grass(v: number): HTMLCanvasElement {
  const p = new Pix().rect(0, 0, S, S, '#4c9a3f');
  for (let i = 0; i < 40; i++) {
    const x = Math.floor(hash(i, v, 1) * S), y = Math.floor(hash(i, v, 2) * S);
    p.px(x, y, hash(i, v, 3) > 0.5 ? '#5cb04a' : '#3f8535');
  }
  for (let i = 0; i < 4; i++) {
    const x = Math.floor(hash(i, v, 4) * 28) + 2, y = Math.floor(hash(i, v, 5) * 28) + 2;
    p.px(x, y, '#78c75e').px(x - 1, y + 1, '#78c75e').px(x + 1, y + 1, '#78c75e');
  }
  return p.canvas();
}

function dirt(v: number): HTMLCanvasElement {
  const p = new Pix().rect(0, 0, S, S, '#c9a46a');
  for (let i = 0; i < 30; i++) {
    const x = Math.floor(hash(i, v, 6) * S), y = Math.floor(hash(i, v, 7) * S);
    p.px(x, y, hash(i, v, 8) > 0.5 ? '#b88f57' : '#d8b67e');
  }
  for (let i = 0; i < 3; i++) {
    const x = Math.floor(hash(i, v, 9) * 28) + 2, y = Math.floor(hash(i, v, 10) * 28) + 2;
    p.rect(x, y, 2, 2, '#9c7a4a').px(x, y, '#e2c99a');
  }
  return p.canvas();
}

function water(frame: number): HTMLCanvasElement {
  const p = new Pix().rect(0, 0, S, S, '#3a7bd5');
  for (let i = 0; i < 4; i++) {
    const y = 4 + i * 8, x = ((i * 9 + frame * 4) % 26) + 2;
    p.line(x, y, x + 4, y, '#8cc4ff').px(x + 5, y - 1, '#8cc4ff');
  }
  return p.canvas();
}

function tree(): HTMLCanvasElement {
  const p = new Pix();
  p.ellipse(17, 26, 11, 4, 'rgba(0,0,0,0.25)');
  p.circle(16, 15, 12, '#2f7a32').circle(12, 11, 6, '#3f9b3a').circle(20, 12, 5, '#3f9b3a').circle(15, 19, 6, '#2a6b2c');
  p.px(11, 9, '#6cc455').px(12, 9, '#6cc455').px(19, 10, '#6cc455');
  return p.outline('#173d1c').canvas();
}

function rock(): HTMLCanvasElement {
  const p = new Pix();
  p.ellipse(16, 21, 11, 7, '#8a8d96').ellipse(13, 18, 6, 4, '#a7abb4').shade(16, 21, 10, '#8a8d96', '#6a6d76');
  p.px(12, 17, '#d0d3da').px(13, 17, '#d0d3da');
  return p.outline('#2c2d33').canvas();
}

const cache = new Map<string, HTMLCanvasElement>();
export function getSprite(name: string, frame = 0): HTMLCanvasElement {
  const key = `${name}:${frame}`;
  let c = cache.get(key);
  if (c) return c;
  const [base, variant] = name.split('-');
  if (base in LOOKS) c = warrior(base, variant === '2');
  else if (base in SLIME_COL) c = slime(base as SlimeKind, frame);
  else if (base === 'grass') c = grass(frame);
  else if (base === 'path') c = dirt(frame);
  else if (base === 'pond') c = water(frame);
  else if (base === 'tree') c = tree();
  else if (base === 'rock') c = rock();
  else throw new Error(`unknown sprite ${name}`);
  cache.set(key, c);
  return c;
}
