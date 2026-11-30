import { MAP, MAP_H, MAP_W, TILE } from '../data/map';
import type { WarriorKind } from '../data/warriors';
import type { Vec } from '../game/path';
import type { GameState } from '../game/state';
import { getSprite, S } from './sprites';

export type UiView = { selectedId: number | null; ghost: { kind: WarriorKind; pos: Vec; ok: boolean; range: number } | null };

/** Render resolution multiplier: art stays on its pixel grid, rotation and shapes use the finer render grid. */
export const RES = 3;

/** Draws a thin ring at render resolution. */
function pxRing(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
}

export class Renderer {
  private ctx: CanvasRenderingContext2D;
  private ground: HTMLCanvasElement;
  private waterTiles: [number, number][] = [];

  constructor(private canvas: HTMLCanvasElement) {
    canvas.width = MAP_W * RES;
    canvas.height = MAP_H * RES;
    this.ctx = canvas.getContext('2d')!;
    this.ctx.imageSmoothingEnabled = false;
    this.ground = this.buildGround();
  }

  private buildGround(): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = MAP_W; c.height = MAP_H;
    const g = c.getContext('2d')!;
    g.imageSmoothingEnabled = false;
    MAP.tiles.forEach((row, r) => [...row].forEach((ch, col) => {
      const x = col * TILE, y = r * TILE, v = (col * 7 + r * 13) % 8;
      if (ch === '#') g.drawImage(getSprite('path', v), x, y);
      else if (ch === '~') this.waterTiles.push([x, y]);
      else g.drawImage(getSprite('grass', v), x, y);
      if (ch === 'T') g.drawImage(getSprite('tree'), x, y);
      if (ch === 'R') g.drawImage(getSprite('rock'), x, y);
    }));
    // darker path edge for readability
    g.fillStyle = 'rgba(60,40,20,0.35)';
    MAP.tiles.forEach((row, r) => [...row].forEach((ch, col) => {
      if (ch !== '#') return;
      const x = col * TILE, y = r * TILE;
      const at = (dc: number, dr: number) => MAP.tiles[r + dr]?.[col + dc];
      if (at(0, -1) !== '#' && r > 0) g.fillRect(x, y, TILE, 2);
      if (at(0, 1) !== '#' && r < MAP.rows - 1) g.fillRect(x, y + TILE - 2, TILE, 2);
      if (at(-1, 0) !== '#' && col > 0) g.fillRect(x, y, 2, TILE);
      if (at(1, 0) !== '#' && col < MAP.cols - 1) g.fillRect(x + TILE - 2, y, 2, TILE);
    }));
    return c;
  }

  draw(state: GameState, ui: UiView, now: number): void {
    const ctx = this.ctx;
    ctx.setTransform(RES, 0, 0, RES, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(this.ground, 0, 0);
    const wf = Math.floor(now * 2) % 2;
    for (const [x, y] of this.waterTiles) ctx.drawImage(getSprite('pond', wf), x, y);

    for (const p of state.pools) {
      ctx.fillStyle = 'rgba(255,90,20,0.45)';
      ctx.fillRect(Math.round(p.pos.x - p.r), Math.round(p.pos.y - p.r / 2), p.r * 2, p.r);
      pxRing(ctx, p.pos.x, p.pos.y, p.r * 0.7, '#ffb347');
    }

    const sel = ui.selectedId != null ? state.warrior(ui.selectedId) : undefined;
    if (sel) this.rangeCircle(sel.pos, sel.eff.globalRange ? 0 : sel.eff.range, true);

    // slimes, back-to-front by y
    const bob = Math.floor(now * 4);
    for (const s of [...state.slimes].sort((a, b) => a.pos.y - b.pos.y)) {
      const img = getSprite(s.kind, (bob + s.id) % 2);
      const x = Math.round(s.pos.x - S / 2), y = Math.round(s.pos.y - S / 2 - 4);
      ctx.drawImage(img, x, y);
      if (s.frozenT > 0) { ctx.fillStyle = 'rgba(180,230,255,0.55)'; ctx.fillRect(x + 6, y + 10, 20, 16); }
      else if (s.slowT > 0) { ctx.fillStyle = 'rgba(150,200,255,0.25)'; ctx.fillRect(x + 6, y + 12, 20, 14); }
      if (s.burnT > 0) { ctx.fillStyle = '#ff7a1a'; ctx.fillRect(x + 14 + ((bob % 3) - 1) * 3, y + 6, 2, 3); }
    }

    for (const w of state.warriors) {
      const tier3 = w.tiers.some((t) => t >= 3) ? 1 : 0;
      const x = Math.round(w.pos.x), y = Math.round(w.pos.y);
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      ctx.beginPath();
      ctx.ellipse(w.pos.x, w.pos.y + 11, 11, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.drawImage(getSprite(`${w.kind}:body`), x - S / 2, y - S / 2);
      ctx.save(); // only the weapon turns; it rotates at render resolution, off the art grid
      ctx.translate(x, y);
      ctx.rotate(w.facing);
      ctx.drawImage(getSprite(`${w.kind}:weapon`), -S / 2, -S / 2);
      ctx.restore();
      ctx.drawImage(getSprite(`${w.kind}:head`, tier3), x - S / 2, y - S / 2);
      if (w === sel) pxRing(ctx, w.pos.x, w.pos.y, 17, '#ffe66b');
    }

    for (const p of state.projectiles) {
      ctx.save();
      ctx.translate(Math.round(p.pos.x), Math.round(p.pos.y));
      ctx.rotate(Math.atan2(p.vel.y, p.vel.x)); // drawn pointing right, turned by the renderer
      if (p.kind === 'thorn') {
        ctx.fillStyle = '#2e5e1e'; ctx.fillRect(-4, -1, 3, 2);
        ctx.fillStyle = '#cfe86a'; ctx.fillRect(-1, -1, 4, 2);
        ctx.fillStyle = '#eaffb0'; ctx.fillRect(3, -1, 2, 2);
      } else if (p.kind === 'shard') {
        ctx.fillStyle = '#5d6068'; ctx.fillRect(-3, -2, 6, 4);
        ctx.fillStyle = '#b4b9c2'; ctx.fillRect(-2, -1, 4, 2);
        ctx.fillStyle = '#e4e7ec'; ctx.fillRect(1, -1, 2, 1);
      } else if (p.kind === 'bolt') {
        ctx.fillStyle = '#1d4a8a'; ctx.fillRect(-4, -3, 8, 6);
        ctx.fillStyle = '#6fd0ff'; ctx.fillRect(-3, -2, 6, 4);
        ctx.fillStyle = '#e7fbff'; ctx.fillRect(0, -2, 2, 1);
      } else {
        ctx.fillStyle = 'rgba(111,208,255,0.8)'; ctx.fillRect(-6, -6, 12, 12);
        ctx.fillStyle = '#e7fbff'; ctx.fillRect(-4, -5, 8, 2);
      }
      ctx.restore();
    }

    for (const e of state.effects) {
      const k = e.t / e.ttl;
      const col: Record<string, string> = {
        ring: '#d9b27a', gust: '#e8fbff', splash: '#8cd9ff', burst: '#9cf06a', freeze: '#d4f4ff', tide: '#6fd0ff', bounce: '#ffffff', lava: '#ff8a3a',
      };
      if (e.kind === 'bounce') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.round(e.pos.x - 6 - k * 4), Math.round(e.pos.y - 10), 2, 2);
        ctx.fillRect(Math.round(e.pos.x + 4 + k * 4), Math.round(e.pos.y - 10), 2, 2);
        continue;
      }
      const r = e.kind === 'freeze' || e.kind === 'tide' ? Math.min(e.r, 60 + k * 500) : e.r * (0.3 + 0.7 * k);
      pxRing(ctx, e.pos.x, e.pos.y, r, col[e.kind]);
      if (e.kind === 'gust' || e.kind === 'ring') pxRing(ctx, e.pos.x, e.pos.y, Math.max(1, r - 3), col[e.kind]);
    }

    if (ui.ghost) {
      const g = ui.ghost;
      this.rangeCircle(g.pos, g.range, g.ok);
      ctx.globalAlpha = 0.75;
      ctx.drawImage(getSprite(g.kind), Math.round(g.pos.x - S / 2), Math.round(g.pos.y - S / 2));
      ctx.globalAlpha = 1;
    }
  }

  private rangeCircle(p: Vec, r: number, ok: boolean) {
    if (r <= 0) return;
    const ctx = this.ctx;
    ctx.fillStyle = ok ? 'rgba(255,255,255,0.14)' : 'rgba(255,60,60,0.22)';
    ctx.beginPath();
    ctx.arc(Math.round(p.x), Math.round(p.y), r, 0, Math.PI * 2);
    ctx.fill();
    pxRing(ctx, p.x, p.y, r, ok ? 'rgba(255,255,255,0.7)' : 'rgba(255,80,80,0.9)');
  }
}
