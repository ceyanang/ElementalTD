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
  /** Clears pixels inside an ellipse (for rings). */
  hole(cx: number, cy: number, rx: number, ry: number) {
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry;
      if (dx * dx + dy * dy <= 1) this.g[y][x] = null;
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

// ---- warriors (upright art; only the weapon layer rotates) ----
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

const GOLD = '#ffd84a', GOLD_HI = '#fff3a6', WHITE = '#ffffff';
/** Element glow colour, also used by the renderer for auras. */
export const GLOW: Record<string, string> = { nature: '#c6ff6a', earth: '#ff9a3c', air: '#bdf1fa', water: '#6fd0ff' };

/** Path 0 (power): the weapon grows more ornate with each upgrade. Drawn pointing right. */
function weaponLevel(p: Pix, kind: string, lv: number) {
  const gl = GLOW[kind];
  if (lv >= 5) { // radiant starburst weapon
    p.line(18, 16, 31, 16, GOLD).line(20, 10, 30, 4, gl).line(20, 22, 30, 28, gl).line(22, 6, 28, 12, gl).line(22, 26, 28, 20, gl);
    p.circle(28, 16, 5, gl).circle(28, 16, 3, WHITE);
    for (let a = 0; a < 8; a++) p.px(28 + Math.cos(a * 0.785) * 7, 16 + Math.sin(a * 0.785) * 7, WHITE);
    return;
  }
  if (lv >= 4) { // flaring core
    p.line(20, 10, 30, 5, GOLD).line(20, 22, 30, 27, GOLD);
    p.ellipse(28, 16, 4, 5, gl).ellipse(28, 16, 2, 3, WHITE);
    p.px(31, 16, gl).px(30, 12, gl).px(30, 20, gl);
    return;
  }
  if (lv >= 3) { // twin blades fan out (major change)
    p.line(19, 15, 30, 7, GOLD).line(19, 17, 30, 25, GOLD).line(20, 15, 31, 11, gl).line(20, 17, 31, 21, gl);
    p.rect(19, 14, 2, 4, GOLD).circle(29, 16, 2, gl).px(29, 15, WHITE);
    return;
  }
  if (lv >= 2) p.rect(20, 14, 1, 5, GOLD).rect(23, 13, 1, 7, GOLD).px(20, 13, GOLD_HI).px(23, 12, GOLD_HI);
  if (lv >= 1) p.circle(29, 16, 1.5, gl).px(29, 15, WHITE);
}

/** Path 1 (speed): cloak accents, then armour and wings. Symmetric. */
function bodyLevel(p: Pix, kind: string, lv: number) {
  const L = LOOKS[kind], gl = GLOW[kind];
  if (lv >= 1) p.rect(7, 21, 18, 2, L.accent).rect(15, 20, 3, 4, GOLD).px(16, 21, GOLD_HI);
  if (lv >= 2) {
    p.circle(12, 28, 2, L.dark).circle(20, 28, 2, L.dark).px(11, 27, L.accent).px(19, 27, L.accent);
    for (let a = 0; a < 15; a++) { const t = Math.PI + (a / 14) * Math.PI; p.px(16 + Math.cos(t) * 10.5, 18 + Math.sin(t) * 9.5, GOLD); }
  }
  if (lv >= 3) { // pauldrons and cape wings (major change)
    p.line(6, 16, 0, 9, L.accent).line(26, 16, 31, 9, L.accent).line(6, 20, 0, 25, L.accent).line(26, 20, 31, 25, L.accent);
    p.line(6, 18, 1, 17, L.cloak).line(26, 18, 30, 17, L.cloak);
    p.circle(7, 17, 4, '#9aa0aa').circle(25, 17, 4, '#9aa0aa').px(6, 15, WHITE).px(24, 15, WHITE);
    p.rect(3, 16, 8, 1, GOLD).rect(21, 16, 8, 1, GOLD);
  }
  if (lv >= 4) { // glowing emblem and wing edges
    p.px(16, 24, gl).px(15, 25, gl).px(17, 25, gl).px(16, 26, gl).px(16, 25, WHITE);
    p.line(0, 9, 0, 25, gl).line(31, 9, 31, 25, gl);
  }
}

/** Path 2 (reach): headgear from a band up to a radiant crown. Symmetric. */
function headLevel(p: Pix, kind: string, lv: number) {
  const L = LOOKS[kind], gl = GLOW[kind];
  if (lv >= 1) p.rect(10, 11, 12, 1, L.accent).px(16, 11, gl);
  if (lv >= 2) { for (let a = 0; a < 11; a++) { const t = Math.PI + (a / 10) * Math.PI; p.px(16 + Math.cos(t) * 7, 14 + Math.sin(t) * 7, GOLD); } p.px(10, 14, gl).px(22, 14, gl); }
  if (lv >= 3) { // elemental crown (major change)
    if (kind === 'nature') p.line(11, 8, 6, 2, '#8b5a2b').line(9, 5, 5, 5, '#8b5a2b').line(21, 8, 26, 2, '#8b5a2b').line(23, 5, 27, 5, '#8b5a2b').px(6, 1, gl).px(26, 1, gl);
    if (kind === 'earth') p.line(11, 8, 9, 1, '#868a93').line(14, 7, 14, 0, '#b4b9c2').line(18, 7, 18, 0, '#b4b9c2').line(21, 8, 23, 1, '#868a93');
    if (kind === 'air') p.line(10, 10, 2, 4, WHITE).line(10, 12, 2, 10, WHITE).line(22, 10, 30, 4, WHITE).line(22, 12, 30, 10, WHITE).line(9, 9, 3, 7, gl).line(23, 9, 29, 7, gl);
    if (kind === 'water') p.line(11, 8, 8, 1, '#4b93e6').line(13, 7, 13, 0, gl).line(16, 6, 16, -1, '#e7fbff').line(19, 7, 19, 0, gl).line(21, 8, 24, 1, '#4b93e6');
    p.circle(16, 10, 1.5, gl).px(16, 9, WHITE);
  }
  if (lv >= 4) p.circle(5, 12, 2, gl).circle(27, 12, 2, gl).px(5, 11, WHITE).px(27, 11, WHITE); // floating gems
  if (lv >= 5) { // halo
    p.ellipse(16, 4, 10, 3, GOLD).hole(16, 4, 8, 1.5);
    p.px(5, 4, WHITE).px(27, 4, WHITE).px(16, 1, WHITE);
  }
}

/** Upright cloak/body: symmetric, never rotated. `lv` is the speed-path level. */
function warriorBody(kind: string, lv: number): HTMLCanvasElement {
  const L = LOOKS[kind], p = new Pix();
  if (lv >= 5) p.ellipse(16, 20, 15.5, 11.5, L.dark).ellipse(16, 20, 14, 10, GLOW[kind]); // flowing aura-cape behind
  p.ellipse(16, 18, 11, 10, L.cloak).shade(16, 18, 10, L.cloak, L.dark);
  p.rect(10, 26, 12, 2, L.dark);
  bodyLevel(p, kind, lv);
  return p.outline(OUT).canvas();
}

/** Weapon layer, drawn pointing right around the sprite centre; the renderer rotates it. `lv` is the power-path level. */
function warriorWeapon(kind: string, lv: number): HTMLCanvasElement {
  const p = new Pix();
  LOOKS[kind].extra(p);
  weaponLevel(p, kind, lv);
  return p.outline(OUT).canvas();
}

/** Upright hood and face (looks at the viewer), never rotated. `lv` is the reach-path level. */
function warriorHead(kind: string, lv: number): HTMLCanvasElement {
  const L = LOOKS[kind];
  const p = new Pix();
  p.circle(16, 14, 7, L.hood);
  p.ellipse(16, 16, 4, 3.5, SKIN);
  p.px(14, 16, OUT).px(18, 16, OUT);
  headLevel(p, kind, lv);
  return p.outline(OUT).canvas();
}

export type Tiers3 = readonly [number, number, number];
/** Cache code for a tier triple (each 0-5). */
export const tiersCode = (t: Tiers3) => t[0] * 36 + t[1] * 6 + t[2];

/** Flattened look (weapon unrotated) for icons and the placement ghost. */
function warrior(kind: string, code: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = S; c.height = S;
  const g = c.getContext('2d')!;
  g.drawImage(getSprite(`${kind}:body`, Math.floor(code / 6) % 6), 0, 0);
  g.drawImage(getSprite(`${kind}:weapon`, Math.floor(code / 36)), 0, 0);
  g.drawImage(getSprite(`${kind}:head`, code % 6), 0, 0);
  return c;
}

// ---- slimes ----
const SLIME_COL: Record<SlimeKind, [string, string, string]> = {
  green: ['#6fd34b', '#3f9a2f', '#c9f7a8'],
  blue: ['#4aa3ff', '#2a62c9', '#c3e3ff'],
  purple: ['#a565e6', '#6c3aa8', '#e3c8ff'],
  orange: ['#ff9a3c', '#c8611c', '#ffd7a8'],
  red: ['#ef4a4a', '#a82424', '#ffc2c2'],
  stone: ['#8c8f98', '#5c5f68', '#c4c7cf'],
};

function slime(kind: SlimeKind, frame: number): HTMLCanvasElement {
  const [c, d, h] = SLIME_COL[kind];
  const big = kind === 'red' || kind === 'stone' ? 1.2 : kind === 'orange' ? 1.08 : 1;
  const rx = (frame ? 11 : 10) * big, ry = (frame ? 8 : 9.5) * big;
  const cy = 18 + (frame ? 2 : 0);
  const p = new Pix();
  p.ellipse(16, cy, rx, ry, c).shade(16, cy, rx, c, d);
  p.ellipse(12, cy - ry * 0.45, 3, 2, h).px(19, cy - ry * 0.55, h);
  if (kind === 'stone') {
    p.line(10, cy - 3, 14, cy + 1, '#4a4d55').line(14, cy + 1, 13, cy + 5, '#4a4d55').line(19, cy - 5, 22, cy, '#4a4d55');
    p.px(16, cy + 3, '#a565e6').px(17, cy + 3, '#a565e6'); // purple peeking through
  }
  p.rect(13, cy - 1, 2, 3, OUT).rect(18, cy - 1, 2, 3, OUT).px(13, cy - 1, '#ffffff').px(18, cy - 1, '#ffffff');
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
  const [base, part] = name.split(':');
  if (base in LOOKS) c = part === 'body' ? warriorBody(base, frame) : part === 'weapon' ? warriorWeapon(base, frame) : part === 'head' ? warriorHead(base, frame) : warrior(base, frame);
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
