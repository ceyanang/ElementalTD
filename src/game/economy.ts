export const ADMIN_CODE = '999';
export const START_MONEY = 650;

/** Money per popped layer. Later rounds pay more so $12-18k upgrades stay reachable by round 80. */
export function layerPay(round: number): number {
  return 1 + Math.floor(round / 15);
}

export function sellValue(spent: number): number {
  return Math.floor(spent * 0.7);
}

export class Economy {
  admin = false;
  constructor(public money = START_MONEY) {}

  canAfford(cost: number): boolean {
    return this.admin || this.money >= cost;
  }

  /** Charges the cost; returns what was actually paid (0 in admin mode). */
  spend(cost: number): number {
    if (this.admin) return 0;
    this.money -= cost;
    return cost;
  }

  earn(n: number): void {
    this.money += n;
  }

  enterCode(raw: string): boolean {
    if (raw.trim() !== ADMIN_CODE) return false;
    this.admin = !this.admin;
    return true;
  }
}
