# Slimes, damage types and the 80 rounds

Written 2026-11-30. This is the first full pass: all 80 rounds exist and a simple bot can win them, but the
numbers are starting values. Rebalance after the new elements land.

## Damage types

Every attack carries one or more types. A slime is blocked only if it is immune to **every** type the attack carries.

| Type | Who has it | Notes |
|------|-----------|-------|
| Sharp | Nature | Stone shells block it |
| Blunt | Earth, Water, Air. Nature too once it takes Rootstrike | Iron shells block it |
| Magic | nobody yet | Reserved for lightning, fire and other ethereal elements. No slime is immune yet |

To add an element: set `sharp`/`blunt`/`magic` in its base stats in `src/data/warriors.ts`. To make a slime immune,
list the types in its `immune` array in `src/data/slimes.ts`.

## Slime roster

| Slime | Layers | Speed | Pops into | BTD6 analogue | Trait |
|-------|-------|-------|-----------|---------------|-------|
| Green | 1 | 1.0 | none | Red | |
| Blue | 2 | 1.3 | Green | Blue | |
| Purple | 3 | 0.9 | Blue | Green | |
| Orange | 4 | 1.7 | Purple | Yellow | |
| Yellow | 5 | 2.1 | Orange | Pink | |
| Red | 7 | 1.4 | 2 Purple | none | splits |
| Stone | 7 | 0.7 | 2 Purple | Lead | shell, immune to sharp |
| Iron | 9 | 0.8 | 2 Orange | Black-ish | shell, immune to blunt |
| Crystal | 15 | 1.6 | 2 Red | Ceramic | |
| Golem | 200 HP | 0.8 | 4 Crystal | MOAB | boss, leak 25 |
| Titan | 450 HP | 0.55 | 4 Golem | BFB | boss, leak 50 |
| Colossus | 2500 HP | 0.4 | 4 Titan | ZOMG | boss, leak 100 |

DDT and BAD are not in: they only appear after round 80 in BTD6.

**Boss rules:** bosses take `pop` as HP damage, pay $0.25 per HP dealt, ignore freeze and stun, and are pushed
25% as far by Air. A leak costs the boss's `leak` value, not its whole layer tree.

## Traits (set per spawn group in `src/data/rounds.ts`)

- `c` camo: can only be targeted by warriors that detect it. Detection comes from a cheap tier-2 upgrade on one
  path of every warrior: Nature Keen Eye, Earth Wider Stance, Water Icy Water, or an Air Updraft aura for others.
- `r` regrow: climbs one layer back every 3 seconds, up to what it was before it was hit. Splits reset the ceiling.
- `f` fortified: a shell needs 2 breaks, a boss has double HP. Boss children are not fortified.

## Economy

Money per popped layer is `1 + floor(round / 15)`. End-of-round bonus is unchanged at `100 + round`.

Air can push any single slime back at most 360px in total, so gusts can't stall a wave forever.

## Milestones

yellow r11, regrow r14, iron r18, camo r22, crystal r26, golem r40, titan r63, colossus r78.

## Checking balance

```bash
BALANCE_LOG=1 npx vitest run tests/balance.test.ts
```

prints one line per round for a frugal bot (`tests/helpers/bot.ts`): lives lost, money, wave time and each warrior's
tiers. At the time of writing it clears all 80 rounds, loses about 25 lives in rounds 7 to 14, then none after that.
The finale is a cliff: making round 80's colossus fortified makes the bot lose. Mid-game is easy for it.
