# ElementalTD Proof of Concept Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A playable browser tower defense proof of concept: one map, 10 rounds, four elemental warriors with 3×5 upgrade trees, slimes that pop and split, PC and phone layouts.

**Architecture:** Pure TypeScript game logic (no DOM) on a fixed 60 tick/s timestep, driven by data files. A canvas renderer draws the map at 768×512 logical pixels with nearest-neighbor scaling; HUD, shop and upgrade panel are HTML/CSS overlays that switch between PC and phone layouts with CSS. Portrait phones rotate the whole game container 90°.

**Tech Stack:** TypeScript 5, Vite 7, Vitest, no runtime dependencies.

**Spec:** `docs/superpowers/specs/2026-11-30-elementaltd-poc-design.md`

## Global Constraints

- Logical resolution 960×540; map canvas 768×512 (24×16 tiles of 32px); top bar 28px; PC sidebar 192px.
- All sprites 32×32, palette-indexed grids in code; `imageSmoothingEnabled = false`, `image-rendering: pixelated`.
- No Bloons TD6 names, characters or art.
- Game logic modules (`src/game`, `src/data`) never import DOM or canvas APIs.
- All balance numbers live in `src/data/*`.
- Start $650, 100 lives, +$1 per layer popped, round bonus $100 + round, sell 70% of spent.
- Admin code `999` toggles; free buys record $0 spent; real balance keeps accruing.
- Phone touch targets ≥ 44×44 CSS px.
- Vite `base: './'` so the build works under a GitHub Pages sub-path.

## Review Focus

1. Entering the code with surrounding spaces (" 999 ") should still work, and any other text should be ignored and cleared. Test: `economy.test.ts › trims code input`.
2. Selling a warrior while it's selected must close the panel and remove it from the targeting and buff sources. Test: `state.test.ts › sell removes warrior and its buffs`.
3. At ×2 speed the simulation must match ×1 exactly, by running two ticks rather than doubling dt. Test: `state.test.ts › double speed equals two ticks`.
4. Pointer coordinates on a rotated (portrait) phone must land on the correct map tile. Test: `layout.test.ts › maps rotated pointer to map coords`.
5. Placing a warrior while a round is running, or on the path, a pond or another warrior, must be rejected cleanly. Test: `state.test.ts › rejects invalid placement`.

---

### Task 1: Scaffold + path geometry

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.ts` (stub), `.gitignore`
- Create: `src/data/map.ts`, `src/game/path.ts`
- Test: `tests/path.test.ts`

**Interfaces:**
- Produces: `type Vec = {x:number;y:number}`; `class Path { constructor(points: Vec[]); length: number; pointAt(dist: number): Vec; distanceToPath(p: Vec): number }`.
- Produces: `MAP: { cols: 24; rows: 16; tiles: string[] /* rows of chars: '.' grass, '#' path, '~' water, 'T' tree, 'R' rock */; waypoints: Vec[] /* px, centre of path tiles, first/last off-screen */ }`; `isBuildable(x:number,y:number): boolean` (false on '#','~','T','R' or outside the map).

- [ ] **Step 1:** `npm init`, then install `vite@7 typescript@5 vitest` as dev dependencies. Scripts: `dev`, `build` (`tsc --noEmit && vite build`), `test` (`vitest run`).
- [ ] **Step 2: Write failing tests:** `pointAt(0)` equals the first waypoint; `pointAt(length)` equals the last; on an L-shaped path `[(0,0),(10,0),(10,10)]` the length is 20 and `pointAt(15)` is `(10,5)`; `distanceToPath((5,3))` is 3; every waypoint in `MAP` lies on a `'#'` tile or off-screen.
- [ ] **Step 3:** Run `npx vitest run tests/path.test.ts`. Expected: FAIL (module missing).
- [ ] **Step 4:** Implement `Path` with cumulative segment lengths, and write `MAP`: a winding path from the left edge to the right edge, plus a pond, trees and rocks.
- [ ] **Step 5:** Run the tests. Expected: PASS. Run `npm run build`. Expected: success.
- [ ] **Step 6:** Commit `feat: scaffold project and path geometry`.

### Task 2: Slimes and the pop model

**Files:**
- Create: `src/data/slimes.ts`, `src/game/slime.ts`
- Test: `tests/slime.test.ts`

**Interfaces:**
- Produces: `type SlimeKind = 'green'|'blue'|'purple'|'orange'|'red'|'stone'`; `SLIMES: Record<SlimeKind,{ speed:number /* rel, 1.0 = 60px/s */; children: SlimeKind[]; shell?: true }>`. Values: green `[]` 1.0, blue `['green']` 1.3, purple `['blue']` 0.9, orange `['purple']` 1.7, red `['purple','purple']` 1.4, stone `['purple','purple']` 0.7 shell.
- Produces: `totalLayers(kind): number` (green 1, blue 2, purple 3, orange 4, red 7, stone 7).
- Produces: `popResult(kind, pop: number, breaksStone: boolean): { survivors: SlimeKind[]; layersPopped: number; blocked: boolean }`. Recursive: each popped layer adds 1 and leftover pop carries into **every** child. A shell with `breaksStone` breaks, gives 1 layer and spends the whole hit (children are returned untouched). A shell without `breaksStone` returns `blocked: true` with the slime unchanged.

- [ ] **Step 1: Write failing tests:**
  - `popResult('green',1,false)` → `{survivors:[], layersPopped:1}`
  - `popResult('blue',1,false).survivors` → `['green']`
  - `popResult('red',1,false)` → survivors `['purple','purple']`, popped 1
  - `popResult('red',2,false)` → survivors `['blue','blue']`, popped 3
  - `popResult('red',4,false)` → survivors `[]`, popped 7
  - `popResult('stone',1,false).blocked` → true
  - `popResult('stone',5,true)` → survivors `['purple','purple']`, popped 1
  - `totalLayers('red')` → 7
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat: slime ladder and pop model`.

### Task 3: Warrior data, upgrade rules, stat computation

**Files:**
- Create: `src/data/warriors.ts`, `src/game/upgrades.ts`
- Test: `tests/upgrades.test.ts`

**Interfaces:**
- Produces: `type WarriorKind = 'nature'|'earth'|'air'|'water'`; `type Tiers = [number,number,number]`.
- Produces: `type Stats = { range:number; interval:number; pierce:number; pop:number; projectiles:number /* thorns/shards per attack */; spread:number /* radians between projectiles */; push:number; pushTargets:number /* Infinity = all in range */; slowPct:number; slowDur:number; freezeDur:number; burnRate:number /* layers/s */; burnDur:number; breaksStone:boolean; ring:boolean /* earth ring wave */; splash:number /* radius px, 0 = none */; splashCount:number; stun:number; globalRange:boolean; burstEvery:number /* s, 0 = none; nature T5 */; burstPop:number; waveEveryN:number /* water T5 leviathan */; wavePop:number; mapFreezeEvery:number; mapFreezeDur:number; auraSlow:number; buffSpeed:number; buffRange:number; buffBreaksStone:boolean; lavaPools:boolean }`.
- Produces: `WARRIORS: Record<WarriorKind,{ name:string; cost:number; base:Stats; paths:[UpgradePath,UpgradePath,UpgradePath] }>`, where `UpgradePath = { name:string; tiers: Upgrade[] /* length 5 */ }` and `Upgrade = { name:string; desc:string; cost:number; mods: Mod[] }`. `Mod = { stat: keyof Stats; op:'add'|'addPct'|'set'|'mul'; value:number|boolean }`. Base stats and every upgrade come from the spec tables.
- Produces: `canBuy(tiers: Tiers, path: 0|1|2): { ok:boolean; reason?: 'maxed'|'locked'|'capped' }`. Rules: a path is `maxed` at 5; `locked` if two other paths already have upgrades; `capped` if the next tier would be 3+ and another path is already ≥ 3.
- Produces: `computeStats(kind, tiers): Stats`. Apply in order: `add` (summed), then `addPct` (summed and applied to base), then `set` (the latest tier wins), then `mul` (the latest `mul` per path per stat wins, and the paths multiply together). For attack speed, `addPct` / `mul` on `interval` *divide* the interval, so "+20% attack speed" means `interval / 1.2`.

- [ ] **Step 1: Write failing tests:**
  - `canBuy([0,0,0],0).ok`
  - `canBuy([2,2,0],2).reason === 'locked'`
  - `canBuy([3,2,0],1).reason === 'capped'`
  - `canBuy([2,2,0],0).ok`
  - `canBuy([5,0,0],0).reason === 'maxed'`
  - `computeStats('water',[2,0,0]).pop === 4`
  - Nature `[0,5,0]` interval ≈ `0.9 / 1.35 / 3`
  - Nature `[2,0,0]` pierce 5
  - Air `[0,0,0]` pop 0; Earth base `breaksStone` true; Nature base false; Nature `[0,0,3]` true
  - Every warrior has 3 paths × 5 upgrades, each with a cost > 0
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement the data from the spec tables and the two functions.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat: warrior data and upgrade rules`.

### Task 4: Targeting

**Files:**
- Create: `src/game/targeting.ts`
- Test: `tests/targeting.test.ts`

**Interfaces:**
- Produces: `type TargetMode = 'first'|'last'|'strong'|'close'`; `pickTargets<T extends {pos:Vec; dist:number; kind:SlimeKind}>(mode, origin: Vec, range: number, slimes: T[], count = 1): T[]`. This filters to slimes in range (`range = Infinity` allowed) and sorts by mode: first = dist desc, last = dist asc, strong = `totalLayers` desc then dist desc, close = Euclidean distance asc.

- [ ] **Step 1: Write failing tests:** one fixture of 4 slimes, with one out of range. Check each mode's top pick, the strong-mode tie-break, and that `count` limits the results.
- [ ] **Step 2–4:** Fail, implement, pass.
- [ ] **Step 5:** Commit `feat: targeting modes`.

### Task 5: Economy and admin code

**Files:**
- Create: `src/game/economy.ts`
- Test: `tests/economy.test.ts`

**Interfaces:**
- Produces: `class Economy { money:number; admin:boolean; constructor(start=650); canAfford(c):boolean; spend(c): number /* amount actually charged: 0 in admin */; earn(n):void; enterCode(raw:string): boolean /* true if recognised */ }`; `sellValue(spent:number) = Math.floor(spent*0.7)`.

- [ ] **Step 1: Write failing tests:**
  - spend reduces money
  - `canAfford` is false when broke
  - `enterCode(' 999 ')` → admin on, `canAfford(1e9)` true, `spend(500)` returns 0 and money unchanged
  - `earn` while admin adds to money
  - a second `enterCode('999')` turns admin off
  - `enterCode('123')` returns false
  - `sellValue(1000) === 700`
- [ ] **Step 2–4:** Fail, implement, pass.
- [ ] **Step 5:** Commit `feat: economy and admin code`.

### Task 6: Simulation (GameState)

**Files:**
- Create: `src/data/rounds.ts`, `src/game/state.ts`, `src/game/warrior.ts` (per-kind attack behaviour)
- Test: `tests/state.test.ts`

**Interfaces:**
- Consumes: Tasks 1–5.
- Produces: `ROUNDS: { kind: SlimeKind; count: number; gap: number }[][]` (the 10 rounds from the spec).
- Produces: `Slime = { id:number; kind:SlimeKind; dist:number; pos:Vec; slowPct:number; slowT:number; frozenT:number; burnRate:number; burnT:number; stunT:number }`.
- Produces: `Warrior = { id:number; kind:WarriorKind; pos:Vec; tiers:Tiers; spent:number; mode:TargetMode; cooldown:number; attackCount:number; stats:Stats }`.
- Produces: `Projectile`, `Effect` (visual only: rings, gusts, splashes), with fields the builder chooses.
- Produces: `class GameState { lives; round /* 0 before the first */; phase:'build'|'wave'|'won'|'lost'; economy:Economy; slimes; warriors; projectiles; effects; path:Path; tick():void /* advance 1/60 s */; startRound():boolean; place(kind,pos):Warrior|null; upgrade(id,path):boolean; sell(id):void; setMode(id,mode):void; canPlace(kind,pos):boolean }`.
- Rules: placement is allowed in either phase. `canPlace` is false on unbuildable tiles, within 20px of the path centre line, within 28px of another warrior, or when the player can't afford it. A leak costs `totalLayers` lives. At the end of a wave, add `100 + round`; after round 10 the phase becomes `won`; at 0 lives it becomes `lost`. Air buffs are computed each tick from the strongest Air in range. Freeze stops movement. Burn pops 1 layer per `1/burnRate` s (breaks Stone if the source does).

- [ ] **Step 1: Write failing tests:**
  - round 1 spawns 20 greens over time and its end bonus pays $101
  - a green that reaches the end costs 1 life; a red costs 7
  - a Nature beside the path pops greens and money rises by 1 per pop
  - a Nature's thorns don't hurt Stone, but an Earth's shards do
  - an Air push lowers a slime's `dist` by 40
  - Water pops a blue in one hit
  - `upgrade` charges the cost and recomputes stats; it fails when `canBuy` fails
  - **double speed equals two ticks:** two `tick()` calls give the same state as running at ×2
  - **sell removes warrior and its buffs:** after selling an Air with Tailwind, a nearby Nature's interval returns to base, and money rises by `sellValue(spent)`
  - **rejects invalid placement:** on the path, on water, overlapping another warrior, or when unaffordable
  - after round 10 clears, the phase is `won`; at 0 lives, `lost`
- [ ] **Step 2:** Run. Expected: FAIL.
- [ ] **Step 3:** Implement. Projectiles travel (thorn 400px/s, bolt 300px/s) and hit the first slime they touch, up to `pierce`. Earth fires `projectiles` shards evenly around 360° (or a ring that hits everything in range). Air uses `pickTargets(mode,…,pushTargets)` and pushes `dist -= push`, clamped to ≥ 0.
- [ ] **Step 4:** Run. Expected: PASS.
- [ ] **Step 5:** Commit `feat: game simulation`.

### Task 7: Pixel art and renderer

**Files:**
- Create: `src/render/palette.ts`, `src/render/sprites.ts`, `src/render/renderer.ts`

**Interfaces:**
- Produces: `getSprite(name: string, frame=0): HTMLCanvasElement`. Names: `nature`, `earth`, `air`, `water` (plus `-2` variants used when any path is ≥ 3), the slime kinds (2 frames each), `thorn`, `shard`, `bolt`, and tiles `grass`, `path`, `water`, `tree`, `rock`. Each is defined as 32 strings of 32 palette characters.
- Produces: `class Renderer { constructor(canvas: HTMLCanvasElement); draw(state: GameState, ui: { selectedId:number|null; ghost: {kind:WarriorKind; pos:Vec; ok:boolean}|null }): void }`. It draws the cached tile layer, then warriors (with the selected one's range circle), slimes (bobbing frames, a slow or freeze tint), projectiles and effects.

- [ ] **Step 1:** Write the sprites and renderer.
- [ ] **Step 2:** Verify with `npm run build`, then run Playwright against `vite preview` and screenshot a state with warriors and slimes placed. Expected: crisp pixels, everything recognisable.
- [ ] **Step 3:** Commit `feat: pixel art sprites and renderer`.

### Task 8: UI, input and layouts

**Files:**
- Create: `src/ui/layout.ts`, `src/ui/hud.ts`, `src/ui/shop.ts`, `src/ui/panel.ts`, `src/ui/input.ts`, `src/style.css`; modify `src/main.ts`, `index.html`
- Test: `tests/layout.test.ts`

**Interfaces:**
- Produces: `computeLayout(vw:number, vh:number, dpr:number, coarse:boolean): { rotated:boolean; phone:boolean; scale:number /* CSS px per logical px */ }`. It sets `rotated = coarse && vh > vw` and `phone = coarse || min(vw,vh) < 500`. It picks the largest integer k such that `960*k/dpr ≤ W` and `540*k/dpr ≤ H` (W and H swapped if rotated), with `scale = k/dpr`; if k < 1, it uses the fractional fit.
- Produces: `toLogical(clientX, clientY, rect: {left,top,width,height}, rotated:boolean): Vec`. This maps a pointer into logical map coordinates, undoing the 90° rotation.
- Behaviour:
  - The HUD shows lives, money (or ∞), round n/10, the code box (behind a key button on phones), the ×1/×2 toggle and Start Round.
  - The shop is a PC sidebar or a phone tray with a tab.
  - The panel is docked left on PC or a bottom sheet on phones. It shows 3 paths × 5 pips, the next upgrade's name, description and cost or lock reason, target mode buttons, and sell for $X.
  - The game loop uses `requestAnimationFrame` with an accumulator: 1 tick per 1/60 s, or 2 ticks at ×2.
  - Win and lose overlays have a Restart button.

- [ ] **Step 1: Write failing tests:**
  - `computeLayout(1920,1080,1,false)` → scale 2, not rotated
  - `computeLayout(390,844,3,true)` → rotated, phone, scale 2/3
  - **maps rotated pointer to map coords:** with a rect for a rotated 540×960 box, the top-right corner maps to logical (0,0)
- [ ] **Step 2–4:** Fail, implement, pass.
- [ ] **Step 5:** Verify with Playwright screenshots at a 1280×720 desktop, an iPhone 13 in landscape and an iPhone 13 in portrait. Place a warrior, open its panel and start round 1.
- [ ] **Step 6:** Commit `feat: HUD, shop, upgrade panel, PC and phone layouts`.

### Task 9: Deploy

**Files:**
- Create: `.github/workflows/deploy.yml` (on push to `main`: `npm ci`, `npm test`, `npm run build`, then upload `dist` with `actions/upload-pages-artifact` and deploy with `actions/deploy-pages`).

- [ ] **Step 1:** Write the workflow.
- [ ] **Step 2:** Run `npm ci && npm test && npm run build` locally. Expected: all pass.
- [ ] **Step 3:** Commit `ci: deploy to GitHub Pages`.
