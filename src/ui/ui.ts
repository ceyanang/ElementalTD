import { ROUNDS } from '../data/rounds';
import { WARRIORS, WARRIOR_KINDS, type WarriorKind } from '../data/warriors';
import { sellValue } from '../game/economy';
import type { Vec } from '../game/path';
import { DT, GameState } from '../game/state';
import { TARGET_MODES } from '../game/targeting';
import { canBuy } from '../game/upgrades';
import { Renderer, type UiView } from '../render/renderer';
import { getSprite, tiersCode } from '../render/sprites';
import { computeLayout, toLogical, type Layout } from './layout';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const SELECT_RADIUS = 24;
const TOUCH_LIFT = 46; // CSS px the placement ghost floats above a finger
const MODE_LABEL = { first: 'First', last: 'Last', strong: 'Strong', close: 'Close' } as const;
const LOCK_LABEL = { maxed: 'Maxed', locked: 'Path locked', capped: 'Capped at 2' } as const;

export class Ui {
  game = new GameState();
  private renderer: Renderer;
  private layout: Layout = computeLayout(innerWidth, innerHeight, devicePixelRatio || 1, false);
  private selectedId: number | null = null;
  private placing: WarriorKind | null = null;
  private ghostPos: Vec | null = null;
  private speed = 1;
  private acc = 0;
  private last = performance.now();
  private panelSig = '';
  private shopSig = '';
  private toastTimer = 0;
  private canvas = $<HTMLCanvasElement>('map');
  private gameEl = $('game');
  private coarse = matchMedia('(pointer: coarse)').matches;

  constructor() {
    this.renderer = new Renderer(this.canvas);
    this.buildShop();
    this.bind();
    this.applyLayout();
    addEventListener('resize', () => this.applyLayout());
    screen.orientation?.addEventListener?.('change', () => this.applyLayout());
    requestAnimationFrame((t) => this.frame(t));
  }

  // ---------- layout ----------
  private applyLayout() {
    this.layout = computeLayout(innerWidth, innerHeight, devicePixelRatio || 1, this.coarse);
    const { scale, rotated, phone, width } = this.layout;
    this.gameEl.classList.toggle('phone', phone);
    this.gameEl.style.width = `${width}px`;
    this.gameEl.style.transform = `translate(-50%, -50%) ${rotated ? 'rotate(90deg)' : ''} scale(${scale})`;
  }

  // ---------- input ----------
  private bind() {
    const c = this.canvas;
    c.addEventListener('pointermove', (e) => this.onMove(e));
    c.addEventListener('pointerdown', (e) => { this.goFullscreen(); this.onMove(e); });
    c.addEventListener('pointerup', (e) => this.onUp(e));
    c.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') this.ghostPos = null; });
    c.addEventListener('contextmenu', (e) => { e.preventDefault(); this.cancel(); });

    $('start').addEventListener('click', () => { this.game.startRound(); this.update(); });
    $('speed').addEventListener('click', () => { this.speed = this.speed === 1 ? 2 : 1; $('speed').textContent = `x${this.speed}`; });
    $('restart').addEventListener('click', () => this.restart());
    $('keyBtn').addEventListener('click', () => {
      const f = $('codeForm');
      f.classList.toggle('open');
      if (f.classList.contains('open')) $<HTMLInputElement>('code').focus();
    });
    $('codeForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = $<HTMLInputElement>('code');
      if (this.game.economy.enterCode(input.value)) this.toast(this.game.economy.admin ? 'Admin mode ON - infinite money' : 'Admin mode OFF');
      else if (input.value.trim()) this.toast('Unknown code');
      input.value = '';
      input.blur();
      $('codeForm').classList.remove('open');
      this.update();
    });
    $('infoClose').addEventListener('click', () => this.closeInfo());
    $('info').addEventListener('click', (e) => { if (e.target === $('info')) this.closeInfo(); });
    $('shopTab').addEventListener('click', () => $('shop').classList.toggle('open'));
    addEventListener('keydown', (e) => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return;
      if (e.key === 'Escape') { if (!$('info').hidden) this.closeInfo(); else this.cancel(); }
      const n = Number(e.key);
      if (n >= 1 && n <= 4) this.choose(WARRIOR_KINDS[n - 1]);
      if (e.key === ' ') { e.preventDefault(); this.game.startRound(); }
    });
  }

  private goFullscreen() {
    if (!this.coarse || document.fullscreenElement) return;
    const el = document.documentElement;
    el.requestFullscreen?.().then(() => (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }).lock?.('landscape')).catch(() => {});
  }

  private pointerToMap(e: PointerEvent): Vec {
    const lift = e.pointerType !== 'mouse' && this.placing ? TOUCH_LIFT : 0;
    return toLogical(e.clientX, e.clientY - lift, this.canvas.getBoundingClientRect(), this.layout.rotated);
  }

  private onMove(e: PointerEvent) {
    if (this.placing) this.ghostPos = this.pointerToMap(e);
  }

  private onUp(e: PointerEvent) {
    const p = this.pointerToMap(e);
    if (this.placing) {
      const w = this.game.place(this.placing, p);
      if (w) { this.placing = null; this.ghostPos = null; this.selectedId = w.id; }
      else if (e.pointerType === 'mouse') this.toast(this.whyNot(this.placing, p));
      this.update();
      return;
    }
    let best: number | null = null, bestD = SELECT_RADIUS;
    for (const w of this.game.warriors) {
      const d = Math.hypot(w.pos.x - p.x, w.pos.y - p.y);
      if (d <= bestD) { bestD = d; best = w.id; }
    }
    this.selectedId = best;
    this.update();
  }

  private whyNot(kind: WarriorKind, p: Vec): string {
    if (!this.game.economy.canAfford(WARRIORS[kind].cost)) return 'Not enough money';
    return "Can't place there";
  }

  private choose(kind: WarriorKind) {
    if (this.placing === kind) { this.cancel(); return; }
    if (!this.game.economy.canAfford(WARRIORS[kind].cost)) { this.toast('Not enough money'); return; }
    this.placing = kind;
    this.selectedId = null;
    this.ghostPos = null;
    if (this.layout.phone) $('shop').classList.remove('open');
    this.update();
  }

  private cancel() {
    this.placing = null;
    this.ghostPos = null;
    this.selectedId = null;
    this.update();
  }

  private restart() {
    this.game = new GameState();
    this.selectedId = null;
    this.placing = null;
    this.speed = 1;
    $('speed').textContent = 'x1';
    this.update();
  }

  private toast(msg: string) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => t.classList.remove('show'), 1600);
  }

  // ---------- info screen ----------
  private openInfo(kind: WarriorKind, owned: readonly number[] = [0, 0, 0]) {
    const d = WARRIORS[kind], b = d.base;
    ($('infoImg') as HTMLImageElement).src = getSprite(kind, tiersCode(owned as [number, number, number])).toDataURL();
    $('infoName').textContent = `${d.name}  $${d.cost}`;
    $('infoBlurb').textContent = d.blurb;
    const stat = (k: string, v: string) => `<span><i>${k}</i> ${v}</span>`;
    $('infoStats').innerHTML = [
      stat('Range', String(b.range)), stat('Attack every', `${b.interval}s`), stat('Pierce', String(b.pierce)),
      stat('Pops', String(b.pop)), stat('Projectiles', String(b.projectiles)),
    ].join('');
    $('infoPaths').innerHTML = d.paths.map((p, pi) => `
      <div class="ipath"><div class="iname">${p.name}</div>${p.tiers.map((t, ti) => `
        <div class="itier ${ti < owned[pi] ? 'got' : ''}"><b>${ti + 1}. ${t.name}</b><span class="icost">$${t.cost}</span><small>${t.desc}</small></div>`).join('')}
      </div>`).join('');
    $('info').hidden = false;
  }

  private closeInfo() { $('info').hidden = true; }

  // ---------- shop ----------
  private buildShop() {
    const items = $('shopItems');
    items.innerHTML = '';
    WARRIOR_KINDS.forEach((k, i) => {
      const d = WARRIORS[k];
      const b = document.createElement('button');
      b.className = 'shop-item';
      b.dataset.kind = k;
      b.title = `${d.name} (${i + 1}): ${d.blurb}`;
      const img = new Image();
      img.src = getSprite(k).toDataURL();
      img.alt = '';
      const label = document.createElement('div');
      label.innerHTML = `<div>${d.name}</div><div class="cost">$${d.cost}</div>`;
      const badge = document.createElement('span');
      badge.className = 'info-btn'; badge.textContent = 'i'; badge.title = `${d.name} upgrades`; badge.setAttribute('role', 'button');
      badge.addEventListener('click', (e) => { e.stopPropagation(); this.openInfo(k); });
      b.append(img, label, badge);
      b.addEventListener('click', () => this.choose(k));
      items.append(b);
    });
  }

  private updateShop() {
    const eco = this.game.economy;
    const sig = `${eco.admin}|${eco.money}|${this.placing}`;
    if (sig === this.shopSig) return;
    this.shopSig = sig;
    for (const b of $('shopItems').children as HTMLCollectionOf<HTMLElement>) {
      const k = b.dataset.kind as WarriorKind;
      b.classList.toggle('poor', !eco.canAfford(WARRIORS[k].cost));
      b.classList.toggle('active', this.placing === k);
    }
    $('shopHint').textContent = this.placing
      ? `Placing ${WARRIORS[this.placing].name}. ${WARRIORS[this.placing].blurb} Right-click or Esc to cancel.`
      : 'Pick a warrior, then click the map. Click a warrior to upgrade it.';
  }

  // ---------- panel ----------
  private updatePanel() {
    const panel = $('panel');
    const w = this.selectedId != null ? this.game.warrior(this.selectedId) : undefined;
    if (!w) { panel.hidden = true; this.panelSig = ''; return; }
    const eco = this.game.economy;
    const def = WARRIORS[w.kind];
    const afford = [0, 1, 2].map((i) => {
      const t = def.paths[i].tiers[w.tiers[i]];
      return t ? eco.canAfford(t.cost) : false;
    });
    const right = w.pos.x < 384;
    const sig = `${w.id}|${w.tiers}|${w.mode}|${afford}|${eco.admin}|${right}|${w.spent}`;
    panel.hidden = false;
    if (sig === this.panelSig) return;
    this.panelSig = sig;
    panel.classList.toggle('right', right);

    const paths = def.paths.map((p, i) => {
      const tier = w.tiers[i];
      const pips = Array.from({ length: 5 }, (_, j) => `<span class="pip ${j < tier ? 'on' : ''}"></span>`).join('');
      const chk = canBuy(w.tiers, i as 0 | 1 | 2);
      const next = p.tiers[tier];
      const btn = chk.ok && next
        ? `<button class="buy ${afford[i] ? '' : 'poor'}" data-path="${i}"><b>${next.name}</b><small>${next.desc}</small><span class="price">${eco.admin ? 'FREE' : '$' + next.cost}</span></button>`
        : `<button class="buy lock" disabled><b>${LOCK_LABEL[chk.reason!]}</b><small>${chk.reason === 'maxed' ? p.tiers[4].name : 'Another path is further along'}</small></button>`;
      return `<div class="path"><div class="ptop"><span class="pname">${p.name}</span><span class="pips">${pips}</span></div>${btn}</div>`;
    }).join('');
    const modes = TARGET_MODES.map((m) => `<button data-mode="${m}" class="${w.mode === m ? 'on' : ''}">${MODE_LABEL[m]}</button>`).join('');
    panel.innerHTML = `
      <div class="ph"><img src="${getSprite(w.kind, tiersCode(w.tiers)).toDataURL()}" alt=""><span class="name">${def.name}</span><button class="info-open" aria-label="Upgrade info">i</button><button class="close" aria-label="Close">X</button></div>
      <div class="modes">${modes}</div>
      <div class="paths">${paths}</div>
      <button class="sell">Sell $${sellValue(w.spent)}</button>`;
    panel.querySelector('.info-open')!.addEventListener('click', () => this.openInfo(w.kind, w.tiers));
    panel.querySelector('.close')!.addEventListener('click', () => { this.selectedId = null; this.update(); });
    panel.querySelector('.sell')!.addEventListener('click', () => { this.game.sell(w.id); this.selectedId = null; this.update(); });
    panel.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach((b) =>
      b.addEventListener('click', () => { this.game.setMode(w.id, b.dataset.mode as typeof w.mode); this.update(); }));
    panel.querySelectorAll<HTMLButtonElement>('[data-path]').forEach((b) =>
      b.addEventListener('click', () => {
        if (!this.game.upgrade(w.id, Number(b.dataset.path) as 0 | 1 | 2)) this.toast('Not enough money');
        this.update();
      }));
  }

  // ---------- per-frame ----------
  private update() {
    const g = this.game;
    $('lives').textContent = String(g.lives);
    const money = $('money');
    money.textContent = g.economy.admin ? '∞' : String(g.economy.money);
    money.classList.toggle('admin', g.economy.admin);
    $('round').textContent = String(g.round);
    $('roundMax').textContent = String(ROUNDS.length);
    const start = $<HTMLButtonElement>('start');
    start.disabled = g.phase !== 'build';
    start.textContent = g.phase === 'wave' ? `Round ${g.round}...` : `Start ${Math.min(g.round + 1, ROUNDS.length)}`;
    this.updateShop();
    this.updatePanel();
    const over = $('overlay');
    over.hidden = g.phase !== 'won' && g.phase !== 'lost';
    if (!over.hidden) {
      $('overTitle').textContent = g.phase === 'won' ? 'Victory!' : 'Defeat';
      $('overText').textContent = g.phase === 'won' ? `All ${ROUNDS.length} rounds cleared with ${g.lives} lives left.` : `The slimes broke through on round ${g.round}.`;
    }
  }

  private frame(t: number) {
    this.acc = Math.min(this.acc + (t - this.last) / 1000, 0.25);
    this.last = t;
    while (this.acc >= DT) {
      for (let i = 0; i < this.speed; i++) this.game.tick();
      this.acc -= DT;
    }
    this.update();
    const ghost: UiView['ghost'] = this.placing && this.ghostPos
      ? { kind: this.placing, pos: this.ghostPos, ok: this.game.canPlace(this.placing, this.ghostPos), range: WARRIORS[this.placing].base.range }
      : null;
    this.renderer.draw(this.game, { selectedId: this.selectedId, ghost }, t / 1000);
    requestAnimationFrame((n) => this.frame(n));
  }
}
