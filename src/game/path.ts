export type Vec = { x: number; y: number };

export class Path {
  readonly length: number;
  private cum: number[] = [0];

  constructor(readonly points: Vec[]) {
    let total = 0;
    for (let i = 1; i < points.length; i++) {
      total += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
      this.cum.push(total);
    }
    this.length = total;
  }

  pointAt(dist: number): Vec {
    const d = Math.max(0, Math.min(this.length, dist));
    for (let i = 1; i < this.points.length; i++) {
      if (d <= this.cum[i] || i === this.points.length - 1) {
        const seg = this.cum[i] - this.cum[i - 1];
        const t = seg === 0 ? 0 : (d - this.cum[i - 1]) / seg;
        const a = this.points[i - 1], b = this.points[i];
        return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
      }
    }
    return { ...this.points[0] };
  }

  distanceToPath(p: Vec): number {
    let best = Infinity;
    for (let i = 1; i < this.points.length; i++) {
      best = Math.min(best, segDist(p, this.points[i - 1], this.points[i]));
    }
    return best;
  }
}

function segDist(p: Vec, a: Vec, b: Vec): number {
  const dx = b.x - a.x, dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  return Math.hypot(p.x - (a.x + dx * t), p.y - (a.y + dy * t));
}
