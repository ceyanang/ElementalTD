# ElementalTD — Proof of Concept Design

Date: 2026-11-30
Status: draft, awaiting approval

## Intent

A browser-based, pixel-art tower defense game in a fantasy world. Its mechanics are heavily
inspired by Bloons TD6, but it has its own characters and art: **elemental warriors** stop
**color-coded slimes** from reaching the end of a path. It must play well on PC and on phones.
On phones it always plays in landscape and has its own touch layout, the way BTD6 has separate
mobile and PC versions.

This first version is a **proof of concept**: one map and 10 rounds, built to show that the core
loop works and feels right. Later versions add more warriors, maps and slime traits.

## Goals

- One playable map with 10 rounds, start to win or lose.
- Four warriors (Nature, Earth, Air, Water), each with 3 upgrade paths of 5 tiers and
  BTD6-style path rules.
- Slimes with layers that drop a color when popped and sometimes split, at different speeds,
  plus one special trait (Stone).
- Targeting modes per warrior: First, Last, Strong, Close.
- Money per pop and per round; lives lost when slimes leak.
- Admin code `999` for infinite money while testing.
- A PC layout and a phone layout, with forced landscape on phones.
- Crisp pixel art at every screen size.

## Non-goals (for this version)

- Saving progress, accounts, menus beyond start/win/lose.
- More than one map, more than 10 rounds, difficulty modes.
- Active abilities (the tier-5 upgrades are passive for now).
- Sound and music (they can be added later; the code should leave room for them).
- Fire or any other warrior beyond the four.

## Anti-goals (failure even if it "works")

- Copying Bloons TD6's characters, names, art, UI art or sounds. The mechanics are borrowed;
  the identity is not.
- Blurry or smeared pixels (non-integer smoothing, image interpolation).
- A phone layout that is just the PC layout shrunk down, with tiny buttons.
- Game logic tangled into drawing code, so balance can't be tested or tuned.

## Approaches considered

1. **Plain HTML canvas + TypeScript, bundled with Vite — chosen.** Own small game loop,
   low-resolution canvas scaled up with nearest-neighbor. Full control over pixel scaling,
   the phone layout and the portrait rotation trick; output is a small static site.
   Cost: input and scaling code are hand-written.
2. **Phaser 3.** Faster start with built-in scenes, input and scaling, but a heavy dependency
   for a simple 2D game, its scaler fights the portrait-rotation trick, and side menus end up
   as in-canvas UI or an awkward mix.
3. **Single HTML file, no build.** Easiest to open but becomes unmanageable with 60 upgrades
   and two layouts, and has no type checking.

The user picked approach 1.

## Decided by the user

- Mechanics: slimes follow a path; leaks cost lives; money each round; warriors placed beside
  the path; 3 upgrade paths × 5 tiers, one path up to tier 5, a second up to tier 2, the third
  locked.
- Top-down fantasy world.
- Targeting modes: First, Last, Strong, Close (Close = nearest to the warrior's own hitbox).
- Slimes are color-coded, split apart, have different speeds and different traits.
- Warriors for this version:
  - **Nature** — cheap, the standard single-target attacker.
  - **Earth** — zone attacker, hits all around itself.
  - **Air** — pure support at base: pushes slimes back along the path, no damage.
  - **Water** — pops 2 layers per hit at base, attacks slower than Nature.
- Scope: one map, 10 rounds.
- Admin code `999`, entered at the top of the screen, gives infinite money.
- Sprites on a **32×32** pixel grid.
- Tech: plain canvas + TypeScript + Vite.

## Design

### Screen and scaling

- Logical resolution **960×540** (16:9).
  - Top bar: 960×28.
  - Map: 24×16 tiles of 32px = 768×512, left-aligned under the top bar.
  - PC right sidebar (shop): 192×512.
- The map is drawn on a 768×512 canvas with `imageSmoothingEnabled = false` and CSS
  `image-rendering: pixelated`. Scaling is measured in **physical screen pixels**
  (`devicePixelRatio`), using the largest whole-number factor that fits. A typical phone in
  landscape is about 390 CSS px tall at 3× density, so ×2 fits crisply. If no whole factor
  ≥ 1 fits, use the largest fractional factor and accept slightly uneven pixels.
- Phones show the **whole map**, like BTD6 mobile, with no zoom or scrolling (my call).
  Warriors appear at roughly 22–24 CSS px, so taps select the nearest warrior within a
  generous 24px radius, and the placement ghost floats above the finger so the finger
  doesn't hide it.
- The HUD, shop and upgrade panel are **HTML/CSS overlays** in a pixel font. This lets the PC
  and phone layouts differ purely through CSS and keeps buttons accessible and crisp.

### Layouts

**PC (fine pointer, wide screen):**
- Top bar: lives, money, round `n/10`, admin code box, speed toggle (×1/×2),
  Start Round button.
- Map fills the left; shop column on the right lists the four warriors with sprite, name
  and cost.
- Clicking a placed warrior opens the upgrade panel docked on the left over the map.

**Phone (coarse pointer):**
- Top bar is slimmer and shows the same items; the admin code box sits behind a small key
  icon that expands it.
- The map fills the screen. The shop is a slim tray on the right that slides in from a tab
  and closes once you place a warrior.
- The upgrade panel slides up from the bottom as a sheet.
- Minimum touch target 44×44 CSS px.
- Placement on touch: tap a warrior in the shop, then drag a ghost on the map (range circle
  shown, red when the spot is invalid), lift to place. Tapping the shop item again cancels.

**Forced landscape:** when the device has a coarse pointer and the viewport is taller than
it is wide, the whole game container is rotated 90° with CSS, and all pointer coordinates
are mapped through the same rotation. On Android, when the game is fullscreen, also try
`screen.orientation.lock('landscape')`; iOS ignores that, which is why the rotation is the
main mechanism.

### Map

- One hand-authored map: grass field, a single winding path from the left edge to the right
  edge, with some decorative trees, rocks and a pond.
- Tiles are 32×32. Warriors can't be placed on path tiles, water, or overlapping another
  warrior (warrior footprint: circle radius 14px).
- The path is a polyline of waypoints; slimes move by distance along it, which also gives
  "progress" for First/Last targeting.

### Slimes

Each slime has a number of **layers**. A hit with pop power *p* removes *p* layers; leftover
pop power carries into the children (overkill).

| Slime | Layers (incl. children) | Speed (relative) | When popped |
|-------|------------------------|------------------|-------------|
| Green | 1 | 1.0 | gone |
| Blue | 2 | 1.3 | → 1 Green |
| Purple | 3 | 0.9 (heavy) | → 1 Blue |
| Orange | 4 | 1.7 | → 1 Purple |
| Red | 7 (1 + 2 Purple) | 1.4 | → **splits into 2 Purple** |
| Stone | 7 (shell + 2 Purple) | 0.7 | shell breaks → **2 Purple** |

- Base speed 1.0 = 60 logical px/s. All numbers are starting values for tuning.
- **Overkill into splits (user's call):** leftover pop power goes through the layers into
  **every** child. A pop-2 hit on a Red (→ 2 Purple) gives 2 Blue. In general, a hit gives
  exactly what the slime would have become after that many layers, and money counts every
  layer removed across all children.
- **Stone trait:** the shell counts as 1 layer but only some attacks can damage it. A hit
  that breaks the shell spends **all** its pop power, so nothing carries into the children
  (my call: it makes Stone feel armored).
- **Shell breakers (my call):** every Earth attack (shards, rings, burn), every Water attack
  (bolts, waves, splash, map-wide hits), any Air gust that pops (Downdraft, Air Blades and
  later), Nature with Rootstrike, and any warrior buffed by Sky Sovereign. Nature's base
  thorns, Air's non-damaging gusts, and freezing alone can't break shells. Attacks that can't
  break shells still push, slow and freeze Stone slimes. In the data this is a `breaksStone`
  flag on each attack.
- A slime that reaches the end costs lives equal to its total remaining layers (Stone counts
  its shell as 1 plus its children).
- Children spawn at the parent's position, slightly staggered along the path so they
  don't stack perfectly.

### Economy and lives

- Start: **$650**, **100 lives**.
- +$1 for each layer popped (including a Stone shell).
- End of round bonus: $100 + round number.
- Selling refunds 70% of everything spent on that warrior.
- **Admin code:** typing `999` into the code box and pressing Enter (or Go) turns on admin
  mode. Money shows as `∞` and nothing costs money. Entering `999` again turns it off. Any
  other code does nothing and the box clears.
- **Admin money rules (my call):** the real balance keeps running while admin is on: pops and
  round bonuses still add to it. Anything bought while admin is on is recorded as $0 spent,
  so it sells for $0. Turning admin off shows the real balance. This rules out the
  "buy free, sell for cash" exploit.

### Rounds

The player presses Start Round; there is a ×1/×2 speed toggle. Rounds don't auto-start in
this version.

| Round | Slimes |
|-------|--------|
| 1 | 20 Green |
| 2 | 30 Green |
| 3 | 20 Green, 10 Blue |
| 4 | 10 Green, 25 Blue |
| 5 | 30 Blue, 5 Purple |
| 6 | 20 Purple, 10 Blue |
| 7 | 15 Purple, 10 Orange |
| 8 | 20 Orange, 5 Stone |
| 9 | 20 Orange, 10 Red |
| 10 | 15 Red, 10 Stone, 20 Orange |

Spawn spacing about 0.5–0.8s, groups in the listed order. Clearing round 10 shows a win
screen; reaching 0 lives shows a lose screen. Both offer Restart.

### Warriors and targeting

Every warrior has: cost, range (radius, px), attack interval (seconds), pierce (how many
slimes one projectile or effect can hit), pop power (layers per hit), and a targeting mode.

Targeting modes (cycle buttons in the upgrade panel, default **First**):
- **First** — furthest along the path.
- **Last** — least far along the path.
- **Strong** — most remaining layers; ties go to furthest along.
- **Close** — nearest to the warrior's position.

Earth's ring attack hits everything in range regardless of target mode; the mode still
appears for consistency, but only affects upgrades that fire at a single target.

**Base stats (starting values for tuning):**

| Warrior | Cost | Range | Interval | Pierce | Pop | Attack |
|---------|------|-------|----------|--------|-----|--------|
| Nature | $200 | 110 | 0.9s | 2 | 1 | a single thorn at the target |
| Earth | $300 | 70 | 1.2s | 1 per shard | 1 | 8 stone shards in a ring |
| Air | $250 | 90 | 1.5s | 3 | 0 | gust pushes targets back 40px along the path |
| Water | $400 | 120 | 1.4s | 1 | 2 | a water bolt at the target |

### Upgrade rules

- 3 paths × 5 tiers per warrior. Tiers within a path are bought in order.
- At most **one** path can go past tier 2. Once any path reaches tier 3, the others are capped
  at 2. At most **two** paths can have any upgrades; once two paths are started, the third is
  locked.
- The upgrade panel shows each path as 5 pips, the next upgrade's name, effect and cost,
  and a lock icon with the reason when it's blocked.
- All tier-5 effects in this version are **passive** (no ability buttons).

### How upgrade effects combine (my call)

- "+N" (pierce, shards) and "+N%" (attack speed, range) **add up** across tiers and paths,
  and the percentages apply to base stats.
- "pop N", "N shards" and "N thorns per attack" **set** that value; a later tier's value
  replaces an earlier one.
- "×N" attack speed **replaces** any earlier ×N on the same path: Overgrowth ×3 means ×3 in
  total, not ×6. It multiplies on top of the percentage bonuses and any upgrades from the
  other path.
- Effects from the two active paths always combine.
- Buffs from Air's Path 3 come from nearby warriors and don't stack with each other; the
  strongest one applies.

### Upgrade trees (draft — the user can edit any of this)

Costs are rough starting points. Tier 5s can't really be reached in 10 rounds without the
admin code; that's fine for a proof of concept.

**Nature**
| Tier | Path 1 — Thorns | Path 2 — Growth | Path 3 — Reach |
|------|-----------------|-----------------|----------------|
| 1 | Sharp Thorns: +1 pierce ($120) | Quick Hands: +15% attack speed ($100) | Long Reach: +25% range ($90) |
| 2 | Barbed Thorns: +2 pierce ($180) | Faster Hands: +20% attack speed ($200) | Keen Eye: +25% range, faster thorns ($150) |
| 3 | Thorn Volley: 3 thorns in a spread ($500) | Twin Thorns: 2 thorns per attack ($600) | Rootstrike: thorns break Stone shells ($650) |
| 4 | Bramble Storm: 5-thorn spread, pierce +2 ($1,800) | Thorn Fury: attack speed ×2 ($2,200) | Ancient Archer: pop 3, +20% range ($2,500) |
| 5 | Heart of the Grove: every 5s, vine burst hits all slimes in range for 3 layers ($12,000) | Overgrowth: attack speed ×3, 3 thorns per attack ($14,000) | Worldtree Sentinel: range covers the whole map, pop 5 ($9,000) |

**Earth**
| Tier | Path 1 — Spikes | Path 2 — Magma | Path 3 — Mountain |
|------|-----------------|----------------|-------------------|
| 1 | More Shards: 10 shards ($150) | Faster Quakes: +20% attack speed ($120) | Wide Stance: +15% range ($100) |
| 2 | Shard Burst: 12 shards ($250) | Rumble: +25% attack speed ($250) | Wider Stance: +15% range ($180) |
| 3 | Quake Ring: replaces shards with a ring wave hitting everything in range ($900) | Molten Shards: shards burn, 1 layer/s for 3s ($850) | Gravel Spray: shards +2 pierce ($600) |
| 4 | Fault Line: ring pops 2, +30% attack speed ($3,000) | Lava Burst: 3 bursts per attack, burn 2 layers/s ($3,500) | Crystal Shards: shards +3 pierce, pop 2 ($2,800) |
| 5 | Tectonic Core: ring pops 4 and stuns slimes 0.5s ($15,000) | Volcano Heart: leaves lava pools on the path in range that burn anything crossing ($16,000) | Mountain King: range ×1.5, shards pierce 10, pop 3 ($12,000) |

**Air**
| Tier | Path 1 — Gust | Path 2 — Stillness | Path 3 — Blades |
|------|---------------|--------------------|-----------------|
| 1 | Strong Gust: push 60px ($100) | Chill Breeze: pushed slimes slowed 25% for 2s ($120) | Tailwind: warriors in range +10% attack speed ($200) |
| 2 | Wide Gust: affects 5 slimes ($200) | Thick Air: slow 40% ($220) | Updraft: warriors in range +10% range ($250) |
| 3 | Whirlwind: lifts slimes and drops them 120px back ($800) | Downdraft: slow lasts 4s and gusts pop 1 layer ($700) | Air Blades: gusts pop 1, pierce 3 ($650) |
| 4 | Cyclone: affects every slime in range ($2,500) | Gale Field: permanent 30% slow aura in range ($2,800) | Razor Wind: gusts pop 2, pierce 6 ($2,400) |
| 5 | Eye of the Storm: every gust is a whirlwind on all slimes in range ($13,000) | Dead Calm: aura slow 60% ($12,000) | Sky Sovereign: warriors in range +30% attack speed and can break Stone shells ($14,000) |

**Water**
| Tier | Path 1 — Tide | Path 2 — Stream | Path 3 — Frost |
|------|---------------|-----------------|----------------|
| 1 | Heavy Drops: pop 3 ($200) | Quick Stream: +20% attack speed ($150) | Cold Water: hit slimes slowed 20% for 1s ($150) |
| 2 | Torrent: pop 4 ($350) | Steady Stream: +25% attack speed ($300) | Icy Water: slow 30% for 2s ($250) |
| 3 | Wave: bolt becomes a wave, pierce 5 ($1,100) | Splash: hits splash in a small radius, 3 extra slimes ($900) | Frost Shot: hit slimes freeze 0.75s ($1,000) |
| 4 | Tidal Surge: pop 6, pierce 8 ($3,500) | Waterfall: attack speed ×2 ($3,200) | Glacier: freeze spreads to nearby slimes ($3,000) |
| 5 | Leviathan: every 3rd attack is a wave hitting every slime on the map for 8 layers ($18,000) | Monsoon: rain over the whole range, hits constantly ($15,000) | Absolute Zero: every 15s freezes every slime on the map for 3s ($14,000) |

Frozen slimes stop moving; while frozen, Stone shells still need an element that can break them.

### Pixel art

- All sprites are 32×32, hand-authored in code as palette-indexed pixel grids (strings or
  arrays), rendered to offscreen canvases at load. No external art files in this version.
- Needed: 4 warriors (with a visible change at tier 3+ of any path), 6 slimes (with a simple
  2-frame bounce), projectiles (thorn, shard, gust, water bolt), path/grass/decoration tiles,
  shop and UI icons.
- Swapping in hand-drawn sprite sheets later must not need changes to game logic.

### Code structure

- **Game logic** (slimes, paths, warriors, targeting, upgrades, economy, rounds) is plain
  TypeScript with no DOM or canvas access, and runs on a fixed timestep (60 ticks/s, ×2 speed
  runs 2 ticks per frame).
- **Rendering** reads game state and draws it; **UI** (HTML overlays) reads state and sends
  commands (place, upgrade, sell, set target, start round, enter code).
- All balance data (stats, costs, upgrade trees, rounds, slime ladder) lives in data files,
  separate from the logic.
- Unit tests (Vitest) cover the upgrade-path rules, layer popping/splitting/overkill, Stone
  immunity, the targeting modes, economy and the admin code.

### Hosting

Builds to a static site. A GitHub Actions workflow deploys it to GitHub Pages, so it can be
opened on a phone by URL. (My call: the phone layout can't really be tested without this.
The repo is public, so Pages is available.)

## Left to the builder

- Exact sprite designs and colors, the pixel font, the map's path shape and decorations.
- Projectile speeds, visual effects and the exact spawn spacing.
- Tuning all numbers above after playtesting. They are starting values, not commitments.
- File and module layout within the structure described.
