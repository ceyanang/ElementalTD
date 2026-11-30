import { MAP, isBuildable } from '../data/map';
import { ROUNDS } from '../data/rounds';
import { BASE_SPEED, SLIMES, type SlimeKind } from '../data/slimes';
import { WARRIORS, type Stats, type WarriorKind } from '../data/warriors';
import { Economy, sellValue } from './economy';
import { Path, type Vec } from './path';
import { popResult, totalLayers } from './slime';
import { inRange, pickTargets, type TargetMode } from './targeting';
import { canBuy, computeStats, type Tiers } from './upgrades';

export const DT = 1 / 60;
export const START_LIVES = 100;
export const MIN_PATH_GAP = 24;
export const WARRIOR_GAP = 28;

export type Slime = {
  id: number; kind: SlimeKind; dist: number; pos: Vec;
  slowPct: number; slowT: number; frozenT: number; stunT: number;
  burnRate: number; burnT: number; burnAcc: number; burnBreaks: boolean;
};

export type Warrior = {
  id: number; kind: WarriorKind; pos: Vec; tiers: Tiers; spent: number; mode: TargetMode;
  cooldown: number; attackCount: number; burstT: number; freezeT: number;
  stats: Stats; eff: Stats; facing: number;
};

export type Projectile = {
  kind: 'thorn' | 'shard' | 'bolt' | 'wave'; pos: Vec; vel: Vec; r: number; life: number;
  pierce: number; hit: Set<number>; src: Stats;
};

export type Effect = { kind: 'ring' | 'gust' | 'splash' | 'burst' | 'freeze' | 'tide' | 'bounce' | 'lava'; pos: Vec; r: number; t: number; ttl: number };

type Pool = { pos: Vec; r: number; t: number };

export class GameState {
  lives = START_LIVES;
  round = 0;
  phase: 'build' | 'wave' | 'won' | 'lost' = 'build';
  economy = new Economy();
  slimes: Slime[] = [];
  warriors: Warrior[] = [];
  projectiles: Projectile[] = [];
  effects: Effect[] = [];
  pools: Pool[] = [];
  path = new Path(MAP.waypoints);
  time = 0;
  private nextId = 1;
  private queue: { kind: SlimeKind; at: number }[] = [];
  private waveT = 0;

  // ---------- commands ----------
  startRound(): boolean {
    if (this.phase !== 'build' || this.round >= ROUNDS.length) return false;
    this.round++;
    this.phase = 'wave';
    this.waveT = 0;
    let t = 0;
    this.queue = [];
    for (const g of ROUNDS[this.round - 1]) {
      for (let i = 0; i < g.count; i++) { this.queue.push({ kind: g.kind, at: t }); t += g.gap; }
    }
    return true;
  }

  canPlace(kind: WarriorKind, pos: Vec): boolean {
    if (this.phase === 'won' || this.phase === 'lost') return false;
    if (!isBuildable(pos.x, pos.y)) return false;
    if (this.path.distanceToPath(pos) < MIN_PATH_GAP) return false;
    if (this.warriors.some((w) => Math.hypot(w.pos.x - pos.x, w.pos.y - pos.y) < WARRIOR_GAP)) return false;
    return this.economy.canAfford(WARRIORS[kind].cost);
  }

  place(kind: WarriorKind, pos: Vec): Warrior | null {
    if (!this.canPlace(kind, pos)) return null;
    const spent = this.economy.spend(WARRIORS[kind].cost);
    const stats = computeStats(kind, [0, 0, 0]);
    const w: Warrior = {
      id: this.nextId++, kind, pos: { ...pos }, tiers: [0, 0, 0], spent, mode: 'first',
      cooldown: 0, attackCount: 0, burstT: 0, freezeT: 0, stats, eff: stats, facing: 0,
    };
    this.warriors.push(w);
    this.refreshBuffs();
    return w;
  }

  upgrade(id: number, path: 0 | 1 | 2): boolean {
    const w = this.warrior(id);
    if (!w || !canBuy(w.tiers, path).ok) return false;
    const cost = WARRIORS[w.kind].paths[path].tiers[w.tiers[path]].cost;
    if (!this.economy.canAfford(cost)) return false;
    w.spent += this.economy.spend(cost);
    w.tiers[path]++;
    w.stats = computeStats(w.kind, w.tiers);
    this.refreshBuffs();
    return true;
  }

  sell(id: number): void {
    const w = this.warrior(id);
    if (!w) return;
    this.economy.earn(sellValue(w.spent));
    this.warriors = this.warriors.filter((x) => x !== w);
    this.refreshBuffs();
  }

  setMode(id: number, mode: TargetMode): void {
    const w = this.warrior(id);
    if (w) w.mode = mode;
  }

  warrior(id: number): Warrior | undefined {
    return this.warriors.find((w) => w.id === id);
  }

  spawnSlime(kind: SlimeKind, dist = 0): Slime {
    const s: Slime = {
      id: this.nextId++, kind, dist, pos: this.path.pointAt(dist),
      slowPct: 0, slowT: 0, frozenT: 0, stunT: 0, burnRate: 0, burnT: 0, burnAcc: 0, burnBreaks: false,
    };
    this.slimes.push(s);
    return s;
  }

  // ---------- simulation ----------
  tick(): void {
    if (this.phase === 'won' || this.phase === 'lost') return;
    this.time += DT;
    if (this.phase === 'wave') this.spawnTick();
    this.refreshBuffs();
    this.moveSlimes();
    for (const w of this.warriors) this.warriorTick(w);
    this.projectileTick();
    this.effects = this.effects.filter((e) => (e.t += DT) < e.ttl);
    this.pools = this.pools.filter((p) => (p.t -= DT) > 0);
    if (this.lives <= 0) { this.lives = 0; this.phase = 'lost'; return; }
    if (this.phase === 'wave' && this.queue.length === 0 && this.slimes.length === 0) {
      this.economy.earn(100 + this.round);
      this.projectiles = [];
      this.phase = this.round >= ROUNDS.length ? 'won' : 'build';
    }
  }

  private spawnTick(): void {
    this.waveT += DT;
    while (this.queue.length && this.queue[0].at <= this.waveT) this.spawnSlime(this.queue.shift()!.kind);
  }

  /** Recomputes each warrior's effective stats from Air buffs (strongest in range wins). */
  refreshBuffs(): void {
    for (const w of this.warriors) {
      let spd = 0, rng = 0, stone = false;
      for (const a of this.warriors) {
        if (a === w || a.kind !== 'air') continue;
        if (!inRange(a.pos, a.stats.range, w.pos)) continue;
        spd = Math.max(spd, a.stats.buffSpeed);
        rng = Math.max(rng, a.stats.buffRange);
        stone ||= a.stats.buffBreaksStone;
      }
      w.eff = {
        ...w.stats,
        interval: w.stats.interval / (1 + spd),
        range: w.stats.range * (1 + rng),
        breaksStone: w.stats.breaksStone || stone,
      };
    }
  }

  private auraSlowAt(p: Vec): number {
    let best = 0;
    for (const a of this.warriors) if (a.stats.auraSlow > best && inRange(a.pos, a.eff.range, p)) best = a.stats.auraSlow;
    return best;
  }

  private moveSlimes(): void {
    for (const s of [...this.slimes]) {
      if (!this.slimes.includes(s)) continue;
      s.slowT = Math.max(0, s.slowT - DT);
      s.frozenT = Math.max(0, s.frozenT - DT);
      s.stunT = Math.max(0, s.stunT - DT);
      for (const p of this.pools) {
        if (Math.hypot(p.pos.x - s.pos.x, p.pos.y - s.pos.y) <= p.r) {
          s.burnRate = Math.max(s.burnRate, 2); s.burnT = Math.max(s.burnT, 1); s.burnBreaks = true;
        }
      }
      if (s.burnT > 0) {
        s.burnT -= DT;
        s.burnAcc += DT * s.burnRate;
        if (s.burnAcc >= 1) {
          s.burnAcc -= 1;
          const kids = this.damage(s, 1, s.burnBreaks);
          if (kids) continue;
        }
      }
      if (s.frozenT > 0 || s.stunT > 0) continue;
      const slow = Math.max(s.slowT > 0 ? s.slowPct : 0, this.auraSlowAt(s.pos));
      s.dist += BASE_SPEED * SLIMES[s.kind].speed * (1 - slow) * DT;
      if (s.dist >= this.path.length) {
        this.lives -= totalLayers(s.kind);
        this.remove(s);
      } else {
        s.pos = this.path.pointAt(s.dist);
      }
    }
  }

  private remove(s: Slime): void {
    const i = this.slimes.indexOf(s);
    if (i >= 0) this.slimes.splice(i, 1);
  }

  /** Pops `pop` layers off a slime. Returns the children (possibly empty), or null if blocked. */
  damage(s: Slime, pop: number, breaksStone: boolean): Slime[] | null {
    if (!this.slimes.includes(s) || pop <= 0) return null;
    const r = popResult(s.kind, pop, breaksStone);
    if (r.blocked) {
      this.effects.push({ kind: 'bounce', pos: { ...s.pos }, r: 10, t: 0, ttl: 0.25 });
      return null;
    }
    this.economy.earn(r.layersPopped);
    this.remove(s);
    return r.survivors.map((k, i) => {
      const c = this.spawnSlime(k, Math.max(0, s.dist - i * 8));
      c.slowPct = s.slowPct; c.slowT = s.slowT; c.frozenT = s.frozenT; c.stunT = s.stunT;
      c.burnRate = s.burnRate; c.burnT = s.burnT; c.burnBreaks = s.burnBreaks;
      return c;
    });
  }

  /** Damage plus on-hit effects (slow, freeze, burn, stun). Returns the slimes now standing where it was. */
  private hit(s: Slime, st: Stats, pop = st.pop): Slime[] {
    const kids = pop > 0 ? this.damage(s, pop, st.breaksStone) : null;
    const affected = kids ?? (this.slimes.includes(s) ? [s] : []);
    for (const t of affected) this.applyStatus(t, st);
    if (st.freezeDur > 0 && st.freezeRadius > 0) {
      for (const o of this.slimes) {
        if (Math.hypot(o.pos.x - s.pos.x, o.pos.y - s.pos.y) <= st.freezeRadius) o.frozenT = Math.max(o.frozenT, st.freezeDur);
      }
      this.effects.push({ kind: 'freeze', pos: { ...s.pos }, r: st.freezeRadius, t: 0, ttl: 0.4 });
    }
    return affected;
  }

  private applyStatus(t: Slime, st: Stats): void {
    if (st.slowPct > 0) { t.slowPct = Math.max(t.slowT > 0 ? t.slowPct : 0, st.slowPct); t.slowT = Math.max(t.slowT, st.slowDur); }
    if (st.freezeDur > 0) t.frozenT = Math.max(t.frozenT, st.freezeDur);
    if (st.stun > 0) t.stunT = Math.max(t.stunT, st.stun);
    if (st.burnRate > 0) { t.burnRate = Math.max(t.burnRate, st.burnRate); t.burnT = Math.max(t.burnT, st.burnDur); t.burnBreaks = st.breaksStone; }
  }

  private warriorTick(w: Warrior): void {
    const st = w.eff;
    const range = st.globalRange ? Infinity : st.range;
    w.cooldown -= DT;

    if (st.burstEvery > 0) {
      w.burstT += DT;
      if (w.burstT >= st.burstEvery) {
        const targets = this.slimes.filter((s) => inRange(w.pos, range, s.pos));
        if (targets.length) {
          w.burstT = 0;
          for (const s of targets) this.hit(s, st, st.burstPop);
          this.effects.push({ kind: 'burst', pos: { ...w.pos }, r: Math.min(range, 400), t: 0, ttl: 0.5 });
        }
      }
    }
    if (st.mapFreezeEvery > 0) {
      w.freezeT += DT;
      if (w.freezeT >= st.mapFreezeEvery && this.slimes.length) {
        w.freezeT = 0;
        for (const s of this.slimes) s.frozenT = Math.max(s.frozenT, st.mapFreezeDur);
        this.effects.push({ kind: 'freeze', pos: { ...w.pos }, r: 900, t: 0, ttl: 0.6 });
      }
    }
    if (w.cooldown > 0) return;

    if (w.kind === 'earth') {
      if (!this.slimes.some((s) => inRange(w.pos, range, s.pos))) return;
      w.cooldown = st.interval;
      w.attackCount++;
      if (st.ring) {
        for (const s of this.slimes.filter((s) => inRange(w.pos, range, s.pos))) this.hit(s, st);
        this.effects.push({ kind: 'ring', pos: { ...w.pos }, r: range, t: 0, ttl: 0.35 });
      } else {
        for (let v = 0; v < st.volleys; v++) {
          const offset = (v / st.volleys) * ((Math.PI * 2) / st.projectiles) + w.attackCount * 0.3;
          for (let i = 0; i < st.projectiles; i++) {
            const a = offset + (i / st.projectiles) * Math.PI * 2;
            this.fire(w, 'shard', a, range / st.projSpeed + 0.05, 5);
          }
        }
      }
      if (st.lavaPools) {
        const t = pickTargets('first', w.pos, range, this.slimes, 1)[0];
        if (t) this.pools.push({ pos: { ...t.pos }, r: 22, t: 4 });
      }
      return;
    }

    const count = w.kind === 'air' ? Math.max(st.pushTargets, st.pop > 0 ? st.pierce : 0) : 1;
    const targets = pickTargets(w.mode, w.pos, range, this.slimes, count);
    if (!targets.length) return;
    w.cooldown = st.interval;
    w.attackCount++;
    const first = targets[0];
    w.facing = Math.atan2(first.pos.y - w.pos.y, first.pos.x - w.pos.x);

    if (w.kind === 'air') {
      targets.forEach((s, i) => {
        if (i < st.pushTargets) { s.dist = Math.max(0, s.dist - st.push); s.pos = this.path.pointAt(s.dist); }
        if (st.pop > 0 && i < st.pierce) this.hit(s, st);
        else this.applyStatus(s, st);
      });
      this.effects.push({ kind: 'gust', pos: { ...w.pos }, r: range, t: 0, ttl: 0.3 });
      return;
    }

    if (w.kind === 'water' && st.waveEveryN > 0 && w.attackCount % st.waveEveryN === 0) {
      for (const s of [...this.slimes]) this.hit(s, st, st.wavePop);
      this.effects.push({ kind: 'tide', pos: { ...w.pos }, r: 900, t: 0, ttl: 0.6 });
      return;
    }

    const life = (range === Infinity ? 1200 : range * 1.4) / st.projSpeed;
    const kind = w.kind === 'nature' ? 'thorn' : st.wave ? 'wave' : 'bolt';
    const r = kind === 'wave' ? 14 : 6;
    for (let i = 0; i < st.projectiles; i++) {
      const a = w.facing + (i - (st.projectiles - 1) / 2) * st.spread;
      this.fire(w, kind, a, life, r);
    }
  }

  private fire(w: Warrior, kind: Projectile['kind'], angle: number, life: number, r: number): void {
    const sp = w.eff.projSpeed;
    this.projectiles.push({
      kind, pos: { ...w.pos }, vel: { x: Math.cos(angle) * sp, y: Math.sin(angle) * sp },
      r, life, pierce: w.eff.pierce, hit: new Set(), src: w.eff,
    });
  }

  private projectileTick(): void {
    const keep: Projectile[] = [];
    for (const p of this.projectiles) {
      p.pos.x += p.vel.x * DT;
      p.pos.y += p.vel.y * DT;
      p.life -= DT;
      for (const s of [...this.slimes]) {
        if (p.pierce <= 0) break;
        if (p.hit.has(s.id) || !this.slimes.includes(s)) continue;
        if (Math.hypot(s.pos.x - p.pos.x, s.pos.y - p.pos.y) > p.r + 10) continue;
        p.hit.add(s.id);
        p.pierce--;
        const center = { ...s.pos };
        const after = this.hit(s, p.src);
        for (const c of after) p.hit.add(c.id);
        if (p.src.splash > 0) {
          const near = this.slimes
            .filter((o) => !p.hit.has(o.id) && Math.hypot(o.pos.x - center.x, o.pos.y - center.y) <= p.src.splash)
            .slice(0, p.src.splashCount);
          for (const o of near) for (const c of this.hit(o, p.src)) p.hit.add(c.id);
          this.effects.push({ kind: 'splash', pos: center, r: p.src.splash, t: 0, ttl: 0.3 });
        }
      }
      if (p.pierce > 0 && p.life > 0) keep.push(p);
    }
    this.projectiles = keep;
  }
}
