import type { Vec } from '../game/path';

export const LOGICAL_H = 540;
export const PC_W = 960;
export const PHONE_W = 768;

export type Layout = { rotated: boolean; phone: boolean; scale: number; width: number; height: number };

/**
 * Picks the CSS scale for the 960×540 (PC) or 768×540 (phone) game box.
 * Prefers a whole number of physical pixels per logical pixel for crispness,
 * unless that would waste more than 15% of the screen; then it fills.
 */
export function computeLayout(vw: number, vh: number, dpr: number, coarse: boolean): Layout {
  const rotated = coarse && vh > vw;
  const phone = coarse || Math.min(vw, vh) < 500;
  const W = rotated ? vh : vw, H = rotated ? vw : vh;
  const width = phone ? PHONE_W : PC_W;
  const fit = Math.min(W / width, H / LOGICAL_H);
  const k = Math.floor(fit * dpr + 1e-9);
  const scale = k >= 1 && k / dpr >= fit * 0.85 ? k / dpr : fit;
  return { rotated, phone, scale, width, height: LOGICAL_H };
}

type Rect = { left: number; top: number; width: number; height: number };

/** Maps a pointer position to logical map coordinates, undoing a 90° clockwise rotation. */
export function toLogical(clientX: number, clientY: number, rect: Rect, rotated: boolean, mapW = 768, mapH = 512): Vec {
  if (!rotated) {
    return { x: ((clientX - rect.left) / rect.width) * mapW, y: ((clientY - rect.top) / rect.height) * mapH };
  }
  return {
    x: ((clientY - rect.top) / rect.height) * mapW,
    y: ((rect.left + rect.width - clientX) / rect.width) * mapH,
  };
}
