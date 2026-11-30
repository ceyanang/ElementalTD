import type { SlimeKind } from './slimes';

export type SpawnGroup = { kind: SlimeKind; count: number; gap: number; camo?: boolean; regrow?: boolean; fort?: boolean };

/**
 * Rounds are written in a compact form: "<count> <kind>@<gap seconds>[:flags]", comma separated, in spawn order.
 * Flags: c = camo, r = regrow, f = fortified (a shell needs 2 breaks; a boss has double HP).
 *
 * Milestones (BTD6 in brackets): yellow r11, regrow r14, iron r18, camo r22 [r24], crystal r26 [ceramic],
 * golem r40 [MOAB r40], titan r63 [BFB], colossus r78 [ZOMG r78].
 */
const SRC: string[] = [
  // 1-10: the proof-of-concept rounds, unchanged
  '20 green@0.8',
  '30 green@0.6',
  '20 green@0.6, 10 blue@0.7',
  '10 green@0.5, 25 blue@0.6',
  '30 blue@0.5, 5 purple@0.8',
  '20 purple@0.7, 10 blue@0.5',
  '15 purple@0.6, 10 orange@0.6',
  '20 orange@0.6, 5 stone@1.0',
  '20 orange@0.5, 10 red@0.8',
  '15 red@0.7, 10 stone@0.9, 20 orange@0.4',
  // 11-20: yellow, regrow, first iron
  '20 orange@0.5, 10 yellow@0.6',
  '30 purple@0.4, 15 yellow@0.5',
  '20 red@0.6, 20 orange@0.4',
  '25 blue@0.4:r, 20 orange@0.45:r, 10 yellow@0.5',
  '12 stone@0.9, 25 yellow@0.4',
  '30 red@0.5, 10 stone@0.9',
  '40 yellow@0.35, 15 red@0.6:r',
  '6 iron@1.2, 20 stone@0.8, 20 orange@0.4',
  '25 red@0.45, 8 iron@1.0, 30 yellow@0.3',
  '40 red@0.4:r, 15 stone@0.7, 12 iron@0.9',
  // 21-30: camo arrives, crystals begin
  '50 yellow@0.28, 20 red@0.4, 10 iron@0.8',
  '20 orange@0.4:c, 30 purple@0.35, 15 stone@0.7',
  '30 yellow@0.35:c, 25 red@0.45, 12 stone@0.7',
  '40 red@0.35, 20 stone@0.6, 16 iron@0.7',
  '35 yellow@0.25:cr, 30 red@0.4:r, 12 iron@0.8',
  '5 crystal@2.0, 30 red@0.4, 20 stone@0.6',
  '10 crystal@1.5, 30 yellow@0.25, 20 iron@0.6',
  '15 crystal@1.2, 20 red@0.4:c, 15 stone@0.6',
  '20 crystal@1.0, 30 yellow@0.25:c, 20 iron@0.6',
  '25 crystal@0.9, 30 red@0.3:r, 20 stone@0.5',
  // 31-40: crystal swarms, fortified shells, first golem
  '30 crystal@0.8, 30 yellow@0.2:c, 25 iron@0.5',
  '34 crystal@0.75, 30 red@0.3:r, 25 stone@0.5',
  '20 crystal@0.7:c, 40 yellow@0.2, 20 iron@0.5',
  '40 crystal@0.65, 25 stone@0.45:f',
  '30 crystal@0.6:r, 30 red@0.3:c, 25 iron@0.45',
  '44 crystal@0.55, 40 yellow@0.18:c, 20 stone@0.45',
  '30 crystal@0.5:c, 30 iron@0.4:f',
  '50 crystal@0.5, 30 red@0.25:cr, 30 stone@0.4',
  '40 crystal@0.45:r, 40 yellow@0.15:cr, 30 iron@0.4',
  '1 golem@1.0, 30 crystal@0.45, 25 stone@0.4',
  // 41-50: golems grow in number
  '2 golem@2.0, 40 crystal@0.4, 30 iron@0.4',
  '2 golem@1.5, 30 crystal@0.4:c, 30 stone@0.35:f',
  '3 golem@2.0, 40 red@0.2:r, 30 yellow@0.15:c',
  '3 golem@1.5, 50 crystal@0.35, 30 iron@0.35:f',
  '4 golem@2.0, 40 crystal@0.35:cr, 30 stone@0.3',
  '4 golem@1.5:c, 50 crystal@0.3, 40 yellow@0.12',
  '5 golem@1.5, 40 crystal@0.3:c, 30 iron@0.3',
  '5 golem@1.2, 50 crystal@0.3:r, 40 stone@0.3:f',
  '6 golem@1.5, 60 crystal@0.28, 40 red@0.15:cr',
  '6 golem@1.2:c, 60 crystal@0.25, 40 iron@0.3:f',
  // 51-62: heavy mixed waves
  '7 golem@1.2, 60 crystal@0.25:c, 40 stone@0.25',
  '7 golem@1.0, 70 crystal@0.22:r, 40 yellow@0.1:cr',
  '8 golem@1.2, 60 crystal@0.22, 50 iron@0.25:f',
  '8 golem@1.0:r, 70 crystal@0.2:c, 50 stone@0.25:f',
  '9 golem@1.0, 70 crystal@0.2:cr, 50 red@0.12:r',
  '9 golem@0.9:c, 80 crystal@0.2, 50 iron@0.22:f',
  '10 golem@0.9, 80 crystal@0.18:c, 60 stone@0.2:f',
  '10 golem@0.8, 80 crystal@0.18:r, 60 yellow@0.08:cr',
  '11 golem@0.9:c, 90 crystal@0.16, 60 iron@0.2:f',
  '12 golem@0.8, 90 crystal@0.16:cr, 60 stone@0.2:f',
  '12 golem@0.8:f, 100 crystal@0.15, 60 red@0.1:cr',
  '14 golem@0.7:c, 100 crystal@0.15:c, 70 iron@0.18:f',
  // 63-77: titans arrive
  '1 titan@1.0, 8 golem@0.8, 60 crystal@0.15:c',
  '1 titan@1.0, 10 golem@0.8:c, 70 crystal@0.15:r',
  '1 titan@1.0, 10 golem@0.7, 60 stone@0.18:f',
  '2 titan@4.0:c, 12 golem@0.7, 70 crystal@0.14:cr',
  '2 titan@4.0, 12 golem@0.7:r, 60 iron@0.18:f',
  '2 titan@3.5, 14 golem@0.6, 80 crystal@0.13:c',
  '2 titan@3.5:c, 14 golem@0.6, 60 stone@0.16:f',
  '3 titan@4.0, 14 golem@0.6:cr, 80 crystal@0.12',
  '3 titan@3.5, 16 golem@0.55, 70 iron@0.15:f',
  '3 titan@3.5:c, 16 golem@0.55:c, 80 crystal@0.12:r',
  '3 titan@3.0, 18 golem@0.5, 70 stone@0.14:f',
  '4 titan@4.0, 18 golem@0.5:cr, 90 crystal@0.1:c',
  '4 titan@3.5:f, 20 golem@0.45, 70 iron@0.14:f',
  '4 titan@3.5:c, 20 golem@0.45:f, 90 crystal@0.1:cr',
  '4 titan@3.0, 22 golem@0.4:c, 80 stone@0.12:f',
  // 78-80: colossus
  '1 colossus@1.0, 3 titan@3.5, 14 golem@0.5, 70 crystal@0.12:c',
  '1 colossus@1.0, 2 titan@3.5:c, 10 golem@0.5, 40 iron@0.14:f',
  '1 colossus@1.0, 3 titan@3.5:f, 8 golem@0.5:c, 50 crystal@0.12:cr',
];

const FLAGS = { c: 'camo', r: 'regrow', f: 'fort' } as const;

function parse(src: string): SpawnGroup[] {
  return src.split(',').map((part) => {
    const m = /^\s*(\d+)\s+(\w+)@([\d.]+)(?::([crf]+))?\s*$/.exec(part);
    if (!m) throw new Error(`bad round group: "${part}"`);
    const g: SpawnGroup = { kind: m[2] as SlimeKind, count: Number(m[1]), gap: Number(m[3]) };
    for (const f of m[4] ?? '') g[FLAGS[f as keyof typeof FLAGS]] = true;
    return g;
  });
}

export const ROUNDS: SpawnGroup[][] = SRC.map(parse);
