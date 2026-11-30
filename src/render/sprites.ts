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

type LevelFn = (p: Pix, lv: number) => void;

/** Filled triangle (peak) with its base on baseY. */
function peak(p: Pix, cx: number, baseY: number, h: number, c: string, tip?: string) {
  for (let i = 0; i < h; i++) p.rect(cx - Math.floor((i + 1) / 2) + 0, baseY - h + 1 + i, Math.floor((i + 1) / 2) * 2 + 1, 1, c);
  if (tip) p.px(cx, baseY - h + 1, tip);
}

// ====================== WEAPON LAYER (path 1 of each warrior), drawn pointing right ======================
const WEAPON: Record<string, LevelFn> = {
  nature: (p, lv) => { // Thorns: bow gets barbed, then a volley, bramble, and a living heart
    if (lv >= 1) p.px(21, 6, '#cfe86a').px(23, 6, '#cfe86a').px(21, 26, '#cfe86a').px(23, 26, '#cfe86a').px(25, 15, '#cfe86a').px(25, 17, '#cfe86a');
    if (lv >= 2) { p.line(23, 9, 25, 13, '#5cc24f').line(25, 13, 24, 15, '#5cc24f').line(23, 23, 25, 19, '#5cc24f').line(25, 19, 24, 17, '#5cc24f').px(24, 10, '#2e5e1e').px(24, 22, '#2e5e1e'); }
    if (lv >= 3) { p.line(17, 14, 27, 9, '#cfe86a').line(17, 18, 27, 23, '#cfe86a').px(28, 9, '#eaffb0').px(28, 23, '#eaffb0'); }
    if (lv >= 4) { for (let a = 0; a < 6; a++) { const t = a * 1.047; p.line(24 + Math.cos(t) * 2, 16 + Math.sin(t) * 2, 24 + Math.cos(t) * 6, 16 + Math.sin(t) * 6, '#2e5e1e').px(24 + Math.cos(t) * 7, 16 + Math.sin(t) * 7, '#cfe86a'); } }
    if (lv >= 5) { p.line(23, 16, 22, 6, '#3f9b3a').line(23, 16, 22, 26, '#3f9b3a').circle(22, 5, 2, '#5cc24f').circle(22, 27, 2, '#5cc24f'); p.circle(24, 16, 3, GLOW.nature).px(24, 16, WHITE).px(23, 15, WHITE); }
  },
  earth: (p, lv) => { // Spikes: stone fists grow spikes, crystal, a quake ring, a tectonic core
    if (lv >= 1) p.px(26, 6, '#b4b9c2').px(25, 5, '#b4b9c2').px(26, 26, '#b4b9c2').px(25, 27, '#b4b9c2');
    if (lv >= 2) { p.circle(23, 8, 5, '#868a93').circle(23, 24, 5, '#868a93').px(21, 6, '#b4b9c2').px(21, 22, '#b4b9c2'); p.line(26, 5, 30, 2, '#b4b9c2').line(26, 27, 30, 30, '#b4b9c2').line(28, 8, 31, 8, '#b4b9c2').line(28, 24, 31, 24, '#b4b9c2'); }
    if (lv >= 3) { for (let a = 0; a < 28; a++) if (a % 4 !== 0) { const t = (a / 28) * 6.283; p.rect(16 + Math.cos(t) * 14.5, 16 + Math.sin(t) * 14.5, 2, 2, a % 2 ? '#7c7f86' : '#a7abb4'); } } // shockwave ring of rubble
    if (lv >= 4) { p.line(21, 6, 24, 10, '#ff9a3c').line(24, 10, 22, 13, '#ff9a3c').line(21, 22, 24, 26, '#ff9a3c').line(24, 26, 22, 29, '#ff9a3c').line(26, 10, 30, 14, '#ffb347').line(26, 22, 30, 18, '#ffb347'); }
    if (lv >= 5) { p.line(24, 12, 28, 16, '#ff9a3c').line(24, 20, 28, 16, '#ff9a3c').circle(29, 16, 4, '#ff9a3c').circle(29, 16, 2, '#ffe0a0').px(29, 16, WHITE); }
  },
  air: (p, lv) => { // Gust: the swirl becomes a funnel, a whirlwind, a cyclone, and the eye of a storm
    if (lv >= 1) for (let a = 0; a < 26; a++) { const t = a * 0.42; p.px(16 + Math.cos(t) * (15 - a * 0.35), 16 + Math.sin(t) * (15 - a * 0.35), '#e8fbff'); }
    if (lv >= 2) for (let i = 0; i < 5; i++) p.ellipse(22 + i * 2, 16, 1.2, 1.6 + i * 1.1, i % 2 ? '#7fd6e8' : '#e8fbff');
    if (lv >= 3) for (let a = 0; a < 30; a++) { const t = a * 0.5; p.px(27 + Math.cos(t) * (1 + a * 0.2), 16 + Math.sin(t) * (1 + a * 0.2), '#ffffff'); }
    if (lv >= 4) { for (let a = 0; a < 22; a++) { const t = a * 0.5 + 3.14; p.px(27 + Math.cos(t) * (1 + a * 0.28), 16 + Math.sin(t) * (1 + a * 0.28), '#7fd6e8'); } p.px(24, 6, '#8b5a2b').px(30, 25, '#8b5a2b').px(21, 26, '#7c7f86'); }
    if (lv >= 5) { p.ellipse(27, 16, 8, 8, '#e8fbff').hole(27, 16, 5.5, 5.5).line(27, 9, 25, 14, '#ffe66b').line(25, 14, 28, 15, '#ffe66b').line(28, 15, 26, 22, '#ffe66b').circle(27, 16, 2, '#bdf1fa'); }
  },
  water: (p, lv) => { // Tide: the orb swells, a wave crests, a trident forms, a leviathan coils the staff
    if (lv >= 1) p.circle(27, 9, 4, '#6fd0ff').px(26, 7, '#e7fbff').px(27, 7, '#e7fbff');
    if (lv >= 2) p.px(22, 5, '#9be3ff').px(31, 12, '#9be3ff').px(23, 13, '#9be3ff').px(30, 3, '#9be3ff').px(21, 9, '#e7fbff');
    if (lv >= 3) { p.ellipse(26, 8, 7, 5, '#4b93e6').hole(27, 10, 4.5, 3.5); p.line(20, 8, 24, 3, WHITE).line(24, 3, 30, 4, WHITE).px(31, 6, WHITE); p.circle(27, 9, 3, '#6fd0ff'); }
    if (lv >= 4) { p.line(24, 6, 24, -2, GOLD).line(27, 6, 27, -2, GOLD).line(30, 6, 30, -2, GOLD).line(24, 6, 30, 6, GOLD).px(24, -1, GOLD_HI).px(30, -1, GOLD_HI); }
    if (lv >= 5) { for (let i = 0; i < 6; i++) { p.line(13 + i * 2, 23 - i * 2 + 2, 15 + i * 2, 21 - i * 2 + 2, i % 2 ? '#2f6fc4' : '#9be3ff'); } p.ellipse(28, 8, 4, 3, '#1d4a8a').px(29, 7, WHITE).px(30, 9, WHITE).px(31, 9, WHITE).px(26, 6, '#6fd0ff').px(24, 8, '#6fd0ff'); }
  },
};

// ====================== BODY LAYER (path 2 of each warrior), symmetric ======================
const BACK: Record<string, [string, string]> = { // lvl-5 cloak behind the body: [edge, fill]
  nature: ['#2a6b2c', '#5cc24f'], earth: ['#8a2f12', '#ff9a3c'], air: ['#94b9cc', '#e8fbff'], water: ['#1d4a8a', '#4b93e6'],
};
const BODY: Record<string, LevelFn> = {
  nature: (p, lv) => { // Growth: leaves, vines and flowers, then bark armour and an overgrown mantle
    if (lv >= 1) p.ellipse(9, 13, 3, 1.6, '#5cc24f').ellipse(23, 13, 3, 1.6, '#5cc24f').px(9, 13, '#256b2b').px(23, 13, '#256b2b');
    if (lv >= 2) { p.line(7, 22, 25, 14, '#3f7d2b').line(7, 23, 25, 15, '#3f7d2b').px(12, 20, '#ff7ab0').px(20, 16, '#ffe36b').px(16, 18, '#ff7ab0'); }
    if (lv >= 3) { p.circle(6, 17, 4, '#8b5a2b').circle(26, 17, 4, '#8b5a2b').line(3, 17, 9, 17, '#5e3b17').line(23, 17, 29, 17, '#5e3b17'); p.ellipse(3, 12, 3, 6, '#5cc24f').ellipse(29, 12, 3, 6, '#5cc24f').line(3, 7, 3, 17, '#256b2b').line(29, 7, 29, 17, '#256b2b'); }
    if (lv >= 4) { p.circle(6, 12, 2, '#ff7ab0').circle(26, 12, 2, '#ff7ab0').px(6, 12, '#ffe36b').px(26, 12, '#ffe36b'); p.px(12, 24, GLOW.nature).px(20, 25, GLOW.nature).px(15, 27, GLOW.nature).px(2, 20, GLOW.nature).px(30, 21, GLOW.nature); }
  },
  earth: (p, lv) => { // Magma: lava cracks spread, obsidian plates form, vents erupt
    if (lv >= 1) p.line(11, 15, 14, 20, '#ff7a1a').line(14, 20, 12, 25, '#ff7a1a').line(21, 14, 18, 19, '#ff7a1a');
    if (lv >= 2) { p.rect(8, 22, 16, 2, '#c8461c').px(10, 22, '#ffd84a').px(16, 23, '#ffd84a').px(21, 22, '#ffd84a').line(18, 19, 20, 24, '#ff7a1a'); }
    if (lv >= 3) { p.ellipse(16, 19, 7, 5, '#2a2430').line(11, 19, 21, 19, '#ff7a1a').line(16, 15, 16, 24, '#ff7a1a'); p.circle(6, 17, 4, '#2a2430').circle(26, 17, 4, '#2a2430').line(3, 17, 9, 17, '#ff7a1a').line(23, 17, 29, 17, '#ff7a1a'); }
    if (lv >= 4) { p.line(6, 13, 5, 7, '#ff7a1a').line(5, 7, 7, 3, '#ffd84a').line(26, 13, 27, 7, '#ff7a1a').line(27, 7, 25, 3, '#ffd84a').px(4, 9, '#ffb347').px(28, 9, '#ffb347').line(13, 17, 13, 23, '#ffd84a').line(19, 17, 19, 23, '#ffd84a'); }
  },
  air: (p, lv) => { // Stillness: frosty calm builds into a cloud mantle
    if (lv >= 1) p.rect(9, 16, 14, 1, '#e8fbff').rect(11, 20, 10, 1, '#e8fbff').rect(13, 24, 6, 1, '#e8fbff');
    if (lv >= 2) { for (let x = 9; x <= 23; x += 2) p.px(x, 27, WHITE).px(x + 1, 28, '#bdf1fa'); p.px(12, 14, WHITE).px(19, 17, WHITE).px(14, 22, WHITE).px(21, 23, WHITE).px(10, 19, WHITE); }
    if (lv >= 3) { for (const [x, y] of [[6, 19], [26, 19], [9, 25], [23, 25], [16, 28]]) p.circle(x, y, 4, WHITE).px(x + 2, y + 2, '#cfe6f2').px(x + 1, y + 3, '#cfe6f2'); }
    if (lv >= 4) { p.circle(7, 13, 3, WHITE).circle(25, 13, 3, WHITE).ellipse(16, 21, 3, 2, '#7fd6e8').px(16, 21, WHITE); }
  },
  water: (p, lv) => { // Stream: wave trim, scales, a waterfall cape and shell armour
    if (lv >= 1) for (let x = 8; x <= 24; x++) p.px(x, 26 + (x % 4 < 2 ? 0 : 1), '#9be3ff');
    if (lv >= 2) { for (let y = 15; y < 25; y += 3) for (let x = 9 + ((y / 3) % 2) * 2; x < 24; x += 4) p.px(x, y, '#6fd0ff').px(x + 1, y + 1, '#6fd0ff'); p.px(4, 13, '#e7fbff').px(28, 11, '#e7fbff').px(3, 18, '#9be3ff'); }
    if (lv >= 3) { p.rect(4, 14, 3, 17, '#6fd0ff').rect(25, 14, 3, 17, '#6fd0ff').rect(5, 14, 1, 17, '#e7fbff').rect(26, 14, 1, 17, '#e7fbff'); p.circle(6, 15, 3, '#ffd7c8').circle(26, 15, 3, '#ffd7c8').line(4, 16, 8, 14, '#e8a98f').line(24, 14, 28, 16, '#e8a98f'); }
    if (lv >= 4) { for (const x of [11, 14, 17, 20]) p.rect(x, 22, 2, 2, WHITE).px(x, 22, '#e7fbff'); p.px(9, 20, WHITE).px(23, 20, WHITE); }
  },
};

// ====================== HEAD LAYER (path 3 of each warrior), symmetric ======================
const HEAD: Record<string, LevelFn> = {
  nature: (p, lv) => { // Reach: a sprig, glowing eyes, antlers, blossoms, a canopy of the world tree
    if (lv >= 1) p.ellipse(12, 9, 2.5, 1.4, '#a7e36b').ellipse(20, 9, 2.5, 1.4, '#a7e36b').px(16, 8, '#a7e36b');
    if (lv >= 2) p.px(14, 16, GLOW.nature).px(18, 16, GLOW.nature).px(13, 7, '#5cc24f').px(19, 7, '#5cc24f');
    if (lv >= 3) p.line(11, 8, 6, 2, '#8b5a2b').line(9, 5, 5, 5, '#8b5a2b').line(21, 8, 26, 2, '#8b5a2b').line(23, 5, 27, 5, '#8b5a2b').line(8, 3, 6, 0, '#8b5a2b').line(24, 3, 26, 0, '#8b5a2b');
    if (lv >= 4) p.circle(5, 5, 1.5, '#ff7ab0').circle(27, 5, 1.5, '#ff7ab0').circle(6, 0, 1.5, '#ff7ab0').circle(26, 0, 1.5, '#ff7ab0').px(5, 5, '#ffe36b').px(27, 5, '#ffe36b');
    if (lv >= 5) { p.ellipse(16, 4, 11, 4, '#2a6b2c').ellipse(14, 3, 6, 2.5, '#3f9b3a').ellipse(21, 4, 4, 2, '#5cc24f').px(10, 6, '#e8453c').px(22, 6, '#e8453c').px(16, 6, '#e8453c').px(12, 2, '#a7e36b').px(19, 3, '#a7e36b'); }
  },
  earth: (p, lv) => { // Mountain: brow band, stone helm, peaks, crystals, a snow-capped summit
    if (lv >= 1) p.rect(10, 10, 12, 2, '#868a93').px(11, 10, '#b4b9c2').px(15, 10, '#b4b9c2');
    if (lv >= 2) p.ellipse(16, 10, 7, 4, '#868a93').rect(9, 12, 14, 1, '#5d6068').px(12, 8, '#b4b9c2').px(13, 8, '#b4b9c2').px(19, 9, '#5d6068');
    if (lv >= 3) { peak(p, 10, 9, 6, '#868a93', '#b4b9c2'); peak(p, 22, 9, 6, '#868a93', '#b4b9c2'); peak(p, 16, 9, 9, '#a7abb4', WHITE); }
    if (lv >= 4) { peak(p, 6, 11, 6, '#c67bff', WHITE); peak(p, 26, 11, 6, '#c67bff', WHITE); peak(p, 3, 14, 4, '#9a4fe0'); peak(p, 29, 14, 4, '#9a4fe0'); }
    if (lv >= 5) { peak(p, 16, 10, 11, '#b4b9c2', WHITE); p.rect(15, 0, 3, 2, WHITE).circle(16, 5, 1.5, '#ff9a3c').px(16, 5, WHITE).circle(4, 4, 1.5, '#868a93').circle(28, 4, 1.5, '#868a93'); }
  },
  air: (p, lv) => { // Blades: a feather, small wings, spread wings, blade-feathers, a crown of wind blades
    if (lv >= 1) p.line(21, 9, 25, 2, '#ffffff').line(22, 9, 26, 3, '#bdf1fa');
    if (lv >= 2) p.line(9, 12, 4, 8, WHITE).line(9, 13, 3, 13, WHITE).line(23, 12, 28, 8, WHITE).line(23, 13, 29, 13, WHITE);
    if (lv >= 3) p.line(10, 10, 2, 4, WHITE).line(10, 12, 1, 10, WHITE).line(10, 14, 2, 16, WHITE).line(22, 10, 30, 4, WHITE).line(22, 12, 31, 10, WHITE).line(22, 14, 30, 16, WHITE).line(9, 9, 3, 6, '#7fd6e8').line(23, 9, 29, 6, '#7fd6e8');
    if (lv >= 4) p.line(2, 4, 0, 1, '#7fd6e8').line(30, 4, 31, 1, '#7fd6e8').line(1, 10, 0, 8, '#7fd6e8').line(31, 10, 31, 8, '#7fd6e8').line(2, 16, 0, 19, '#7fd6e8').line(30, 16, 31, 19, '#7fd6e8');
    if (lv >= 5) { for (const [x, h, c] of [[10, 5, '#7fd6e8'], [13, 8, '#bdf1fa'], [16, 10, WHITE], [19, 8, '#bdf1fa'], [22, 5, '#7fd6e8']] as [number, number, string][]) p.line(x, 8, x, 8 - h, c).px(x, 8 - h - 1, WHITE); }
  },
  water: (p, lv) => { // Frost: flecks of ice, a frost rim, an icicle crown, crystal horns, a snowflake halo
    if (lv >= 1) p.px(12, 9, WHITE).px(19, 8, WHITE).px(15, 7, '#e7fbff').px(22, 12, '#e7fbff');
    if (lv >= 2) for (let a = 0; a < 11; a++) { const t = Math.PI + (a / 10) * Math.PI; p.px(16 + Math.cos(t) * 7, 14 + Math.sin(t) * 7, '#9be3ff'); }
    if (lv >= 3) p.line(11, 8, 8, 1, '#4b93e6').line(13, 7, 13, 0, '#9be3ff').line(16, 6, 16, -1, '#e7fbff').line(19, 7, 19, 0, '#9be3ff').line(21, 8, 24, 1, '#4b93e6');
    if (lv >= 4) { p.line(10, 10, 3, 4, '#9be3ff').line(10, 12, 3, 10, '#9be3ff').line(22, 10, 29, 4, '#9be3ff').line(22, 12, 29, 10, '#9be3ff').px(2, 3, WHITE).px(2, 9, WHITE).px(30, 3, WHITE).px(30, 9, WHITE); }
    if (lv >= 5) { p.ellipse(16, 4, 10, 3, '#9be3ff').hole(16, 4, 8, 1.5).line(16, 0, 16, 7, WHITE).line(12, 4, 20, 4, WHITE).line(13, 1, 19, 7, '#e7fbff').line(19, 1, 13, 7, '#e7fbff'); }
  },
};

/** Upright cloak/body: symmetric, never rotated. `lv` is the speed-path level. */
function warriorBody(kind: string, lv: number): HTMLCanvasElement {
  const L = LOOKS[kind], p = new Pix();
  if (lv >= 5) p.ellipse(16, 20, 15.5, 11.5, BACK[kind][0]).ellipse(16, 20, 14, 10, BACK[kind][1]); // elemental mantle behind
  p.ellipse(16, 18, 11, 10, L.cloak).shade(16, 18, 10, L.cloak, L.dark);
  p.rect(10, 26, 12, 2, L.dark);
  BODY[kind](p, lv);
  return p.outline(OUT).canvas();
}

/** Weapon layer, drawn pointing right around the sprite centre; the renderer rotates it. `lv` is the power-path level. */
function warriorWeapon(kind: string, lv: number): HTMLCanvasElement {
  const p = new Pix();
  LOOKS[kind].extra(p);
  WEAPON[kind](p, lv);
  return p.outline(OUT).canvas();
}

/** Upright hood and face (looks at the viewer), never rotated. `lv` is the reach-path level. */
function warriorHead(kind: string, lv: number): HTMLCanvasElement {
  const L = LOOKS[kind];
  const p = new Pix();
  p.circle(16, 14, 7, L.hood);
  p.ellipse(16, 16, 4, 3.5, SKIN);
  p.px(14, 16, OUT).px(18, 16, OUT);
  HEAD[kind](p, lv);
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
