export type WarriorKind = 'nature' | 'earth' | 'air' | 'water';
export const WARRIOR_KINDS: WarriorKind[] = ['nature', 'earth', 'air', 'water'];

export type Stats = {
  range: number; interval: number; pierce: number; pop: number;
  projectiles: number; spread: number; projSpeed: number; volleys: number;
  push: number; pushTargets: number;
  slowPct: number; slowDur: number; freezeDur: number; freezeRadius: number;
  burnRate: number; burnDur: number;
  sharp: boolean; blunt: boolean; magic: boolean; detect: boolean;
  ring: boolean; wave: boolean; splash: number; splashCount: number; stun: number;
  globalRange: boolean; burstEvery: number; burstPop: number;
  waveEveryN: number; wavePop: number; mapFreezeEvery: number; mapFreezeDur: number;
  auraSlow: number; buffSpeed: number; buffRange: number; buffBlunt: boolean; buffDetect: boolean;
  lavaPools: boolean;
};

export type Mod = { stat: keyof Stats; op: 'add' | 'addPct' | 'set' | 'mul'; value: number | boolean };
export type Upgrade = { name: string; desc: string; cost: number; mods: Mod[] };
export type UpgradePath = { name: string; tiers: Upgrade[] };
export type WarriorDef = { name: string; cost: number; blurb: string; base: Stats; paths: [UpgradePath, UpgradePath, UpgradePath] };

const DEFAULTS: Stats = {
  range: 100, interval: 1, pierce: 1, pop: 1, projectiles: 1, spread: 0, projSpeed: 400, volleys: 1,
  push: 0, pushTargets: 0, slowPct: 0, slowDur: 0, freezeDur: 0, freezeRadius: 0,
  burnRate: 0, burnDur: 0, sharp: false, blunt: false, magic: false, detect: false, ring: false, wave: false, splash: 0, splashCount: 0, stun: 0,
  globalRange: false, burstEvery: 0, burstPop: 0, waveEveryN: 0, wavePop: 0, mapFreezeEvery: 0, mapFreezeDur: 0,
  auraSlow: 0, buffSpeed: 0, buffRange: 0, buffBlunt: false, buffDetect: false, lavaPools: false,
};

const add = (stat: keyof Stats, value: number): Mod => ({ stat, op: 'add', value });
const pct = (stat: keyof Stats, value: number): Mod => ({ stat, op: 'addPct', value });
const set = (stat: keyof Stats, value: number | boolean): Mod => ({ stat, op: 'set', value });
const mul = (stat: keyof Stats, value: number): Mod => ({ stat, op: 'mul', value });
const up = (name: string, desc: string, cost: number, ...mods: Mod[]): Upgrade => ({ name, desc, cost, mods });

export const WARRIORS: Record<WarriorKind, WarriorDef> = {
  nature: {
    name: 'Nature', cost: 200, blurb: 'Cheap thorn-thrower. Hits one slime at a time.',
    base: { ...DEFAULTS, range: 110, interval: 0.9, pierce: 2, pop: 1, projSpeed: 420, sharp: true },
    paths: [
      { name: 'Thorns', tiers: [
        up('Sharp Thorns', '+1 pierce', 120, add('pierce', 1)),
        up('Barbed Thorns', '+2 pierce', 180, add('pierce', 2)),
        up('Thorn Volley', 'Throws 3 thorns in a spread', 500, set('projectiles', 3), set('spread', 0.25)),
        up('Bramble Storm', '5-thorn spread, +2 pierce', 1800, set('projectiles', 5), add('pierce', 2)),
        up('Heart of the Grove', 'Every 5s, vines hit all slimes in range for 3 layers', 12000, set('burstEvery', 5), set('burstPop', 3)),
      ] },
      { name: 'Growth', tiers: [
        up('Quick Hands', '+15% attack speed', 100, pct('interval', 0.15)),
        up('Faster Hands', '+20% attack speed', 200, pct('interval', 0.2)),
        up('Twin Thorns', '2 thorns per attack', 600, set('projectiles', 2), set('spread', 0.12)),
        up('Thorn Fury', 'Attack speed x2', 2200, mul('interval', 2)),
        up('Overgrowth', 'Attack speed x3, 3 thorns per attack', 14000, mul('interval', 3), set('projectiles', 3)),
      ] },
      { name: 'Reach', tiers: [
        up('Long Reach', '+25% range', 90, pct('range', 0.25)),
        up('Keen Eye', '+25% range, faster thorns, sees camo slimes', 150, pct('range', 0.25), pct('projSpeed', 0.4), set('detect', true)),
        up('Rootstrike', 'Thorns also strike as blunt, so they break Stone shells', 650, set('blunt', true)),
        up('Ancient Archer', 'Pops 3 layers, +20% range', 2500, set('pop', 3), pct('range', 0.2)),
        up('Worldtree Sentinel', 'Sees the whole map, pops 5', 9000, set('globalRange', true), set('pop', 5)),
      ] },
    ],
  },
  earth: {
    name: 'Earth', cost: 300, blurb: 'Bursts stone shards all around itself.',
    base: { ...DEFAULTS, range: 70, interval: 1.2, pierce: 1, pop: 1, projectiles: 8, projSpeed: 300, blunt: true },
    paths: [
      { name: 'Spikes', tiers: [
        up('More Shards', '10 shards', 150, set('projectiles', 10)),
        up('Shard Burst', '12 shards', 250, set('projectiles', 12)),
        up('Quake Ring', 'A ring wave hits everything in range', 900, set('ring', true)),
        up('Fault Line', 'Ring pops 2, +30% attack speed', 3000, set('pop', 2), pct('interval', 0.3)),
        up('Tectonic Core', 'Ring pops 4 and stuns 0.5s', 15000, set('pop', 4), set('stun', 0.5)),
      ] },
      { name: 'Magma', tiers: [
        up('Faster Quakes', '+20% attack speed', 120, pct('interval', 0.2)),
        up('Rumble', '+25% attack speed', 250, pct('interval', 0.25)),
        up('Molten Shards', 'Shards burn 1 layer/s for 3s', 850, set('burnRate', 1), set('burnDur', 3)),
        up('Lava Burst', '3 bursts per attack, burn 2 layers/s', 3500, set('volleys', 3), set('burnRate', 2)),
        up('Volcano Heart', 'Lava pools on the path burn anything crossing', 16000, set('lavaPools', true)),
      ] },
      { name: 'Mountain', tiers: [
        up('Wide Stance', '+15% range', 100, pct('range', 0.15)),
        up('Wider Stance', '+15% range, sees camo slimes', 180, pct('range', 0.15), set('detect', true)),
        up('Gravel Spray', 'Shards +2 pierce', 600, add('pierce', 2)),
        up('Crystal Shards', 'Shards +3 pierce, pop 2', 2800, add('pierce', 3), set('pop', 2)),
        up('Mountain King', 'Range x1.5, pierce 10, pop 3', 12000, mul('range', 1.5), set('pierce', 10), set('pop', 3)),
      ] },
    ],
  },
  air: {
    name: 'Air', cost: 250, blurb: 'Support. Gusts push slimes back. No damage.',
    base: { ...DEFAULTS, range: 90, interval: 1.5, pierce: 3, pop: 0, push: 40, pushTargets: 3, blunt: true },
    paths: [
      { name: 'Gust', tiers: [
        up('Strong Gust', 'Push 60px', 100, set('push', 60)),
        up('Wide Gust', 'Affects 5 slimes', 200, set('pushTargets', 5)),
        up('Whirlwind', 'Throws slimes 120px back', 800, set('push', 120)),
        up('Cyclone', 'Affects every slime in range', 2500, set('pushTargets', Infinity)),
        up('Eye of the Storm', 'Huge whirlwinds, +30% attack speed', 13000, set('push', 170), pct('interval', 0.3)),
      ] },
      { name: 'Stillness', tiers: [
        up('Chill Breeze', 'Pushed slimes slowed 25% for 2s', 120, set('slowPct', 0.25), set('slowDur', 2)),
        up('Thick Air', 'Slow 40%', 220, set('slowPct', 0.4)),
        up('Downdraft', 'Slow lasts 4s, gusts pop 1 layer', 700, set('slowDur', 4), set('pop', 1)),
        up('Gale Field', '30% slow aura in range', 2800, set('auraSlow', 0.3)),
        up('Dead Calm', '60% slow aura', 12000, set('auraSlow', 0.6)),
      ] },
      { name: 'Blades', tiers: [
        up('Tailwind', 'Warriors in range +10% attack speed', 200, set('buffSpeed', 0.1)),
        up('Updraft', 'Warriors in range +10% range and see camo slimes', 250, set('buffRange', 0.1), set('buffDetect', true)),
        up('Air Blades', 'Gusts pop 1, pierce 3', 650, set('pop', 1), set('pierce', 3)),
        up('Razor Wind', 'Gusts pop 2, pierce 6', 2400, set('pop', 2), set('pierce', 6)),
        up('Sky Sovereign', 'Warriors in range +30% attack speed and strike as blunt too', 14000, set('buffSpeed', 0.3), set('buffBlunt', true)),
      ] },
    ],
  },
  water: {
    name: 'Water', cost: 400, blurb: 'Slow, heavy bolts that pop 2 layers.',
    base: { ...DEFAULTS, range: 120, interval: 1.4, pierce: 1, pop: 2, projSpeed: 320, blunt: true },
    paths: [
      { name: 'Tide', tiers: [
        up('Heavy Drops', 'Pops 3', 200, set('pop', 3)),
        up('Torrent', 'Pops 4', 350, set('pop', 4)),
        up('Wave', 'Bolt becomes a wave, pierce 5', 1100, set('wave', true), set('pierce', 5)),
        up('Tidal Surge', 'Pops 6, pierce 8', 3500, set('pop', 6), set('pierce', 8)),
        up('Leviathan', 'Every 3rd attack hits every slime on the map for 8', 18000, set('waveEveryN', 3), set('wavePop', 8)),
      ] },
      { name: 'Stream', tiers: [
        up('Quick Stream', '+20% attack speed', 150, pct('interval', 0.2)),
        up('Steady Stream', '+25% attack speed', 300, pct('interval', 0.25)),
        up('Splash', 'Hits splash onto 3 nearby slimes', 900, set('splash', 40), set('splashCount', 3)),
        up('Waterfall', 'Attack speed x2', 3200, mul('interval', 2)),
        up('Monsoon', 'Attack speed x4, bigger splash', 15000, mul('interval', 4), set('splash', 60), set('splashCount', 5)),
      ] },
      { name: 'Frost', tiers: [
        up('Cold Water', 'Hits slow 20% for 1s', 150, set('slowPct', 0.2), set('slowDur', 1)),
        up('Icy Water', 'Slow 30% for 2s, sees camo slimes', 250, set('slowPct', 0.3), set('slowDur', 2), set('detect', true)),
        up('Frost Shot', 'Hits freeze for 0.75s', 1000, set('freezeDur', 0.75)),
        up('Glacier', 'Freeze spreads to nearby slimes', 3000, set('freezeRadius', 50)),
        up('Absolute Zero', 'Every 15s freezes every slime for 3s', 14000, set('mapFreezeEvery', 15), set('mapFreezeDur', 3)),
      ] },
    ],
  },
};
