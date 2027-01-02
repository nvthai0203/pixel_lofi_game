import { isOvercast, mix, type Look } from '../scenery/look';
import type { Painter, Px } from './room';

const MOONLIGHT = '#fff0c4';

/** The sky from the top of the picture to the bottom. `night` has the colours it gets after dark. */
export function paintSkyBands(px: Px, look: Look, night: readonly string[], w: number, h: number): void {
  night.forEach((color, i) => {
    px(mix(color, look.sky[i]!, look.light), 0, Math.floor((i * h) / 4), w, Math.ceil(h / 4));
  });
}

const dotted = (px: Px, color: string, x: number, y: number, r: number, inside: (dx: number, dy: number) => boolean) => {
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      if (Math.hypot(dx, dy) < r + 0.3 && inside(dx, dy)) px(color, x + dx, y + dy, 1, 1);
    }
  }
};

/** Hidden by daylight. `behind` is the night sky around it. */
export function paintMoon(px: Px, look: Look, behind: string, x: number, y: number, r: number, full = false): void {
  if (look.light > 0.9) return;
  const sky = mix(behind, look.sky[0], look.light);
  const bite = (dx: number, dy: number) => Math.hypot(dx + r * 0.6, dy + r * 0.45) < r * 0.9;
  dotted(px, mix(MOONLIGHT, sky, look.light), x, y, r, (dx, dy) => full || !bite(dx, dy));
}

/** Rises on the left and sets on the right. Behind the clouds in rain and snow. */
export function paintSun(px: Px, look: Look, w: number, h: number, r: number): void {
  const day = (look.hour - 5.5) / 13;
  if (isOvercast(look) || look.light < 0.3 || day < 0 || day > 1) return;
  const x = Math.round(w * (0.08 + 0.84 * day));
  const y = Math.round(h * (0.86 - 0.68 * Math.sin(day * Math.PI)));
  const all = () => true;
  dotted(px, mix(look.sky[1], look.sunColor, 0.45), x, y, r + 2, (dx, dy) => Math.hypot(dx, dy) < r + 1 || (dx + dy) % 2 === 0);
  dotted(px, mix(look.sunColor, '#ffffff', 0.35), x, y, r, all);
}

/** Only in clear nights. */
export function paintStars(px: Px, look: Look, night: readonly string[], w: number, h: number, count: number): void {
  if (isOvercast(look) || look.light > 0.6) return;
  for (let i = 0; i < count * (look.blackout ? 2.5 : 1); i++) {
    const y = (i * 23 + 3) % Math.floor(h * 0.6);
    const behind = night[Math.floor((y * 4) / h)]!;
    const bright = (i % 3 === 0 ? 0.95 : 0.55) * (1 - look.light);
    px(mix(behind, '#eef0ff', bright), (i * 61 + 7) % w, y, 1, 1);
  }
}

/** One small cloud, `w` wide. */
function paintCloud(px: Px, color: string, shade: string, x: number, y: number, w: number): void {
  px(shade, x, y + 3, w, 3);
  px(color, x + 1, y + 2, w - 2, 3);
  px(color, x + Math.floor(w * 0.2), y + 1, Math.floor(w * 0.35), 2);
  px(color, x + Math.floor(w * 0.45), y, Math.floor(w * 0.3), 3);
}

/** Small clouds behind a window. They move on a little whenever the view is painted again. */
export function paintWindowClouds(px: Px, look: Look, w: number, h: number): void {
  if (look.light < 0.15) return;
  const color = mix(look.sky[1], look.clouds, 0.8 * look.light);
  const shade = mix(look.sky[2], look.clouds, 0.4 * look.light);
  for (let i = 0; i * 44 < w + 30; i++) {
    const x = ((i * 44 + Math.floor(look.hour * 12)) % (w + 40)) - 24;
    paintCloud(px, color, shade, x, 3 + ((i * 7) % Math.max(1, Math.floor(h * 0.3))), 15 + ((i * 5) % 9));
  }
}

/** White clouds for the street, which are tinted and slowly drift. Seamless from right to left. */
export const CLOUDS_SIZE = { w: 512, h: 64 };
export const paintClouds: Painter = (px, w) => {
  [
    [12, 8, 46],
    [92, 26, 30],
    [150, 5, 34],
    [214, 20, 52],
    [300, 10, 28],
    [352, 30, 40],
    [420, 6, 58],
  ].forEach(([x, y, cw]) => {
    for (const at of [x!, x! - w]) {
      paintCloud(px, '#ffffff', '#d3dcee', at, y!, cw!);
      paintCloud(px, '#ffffff', '#ffffff', at + 6, y! - 3, Math.floor(cw! * 0.5));
    }
  });
};

/** Patches of sunshine on the floor, one per window pane, leaning away from the sun. */
export const sunshinePainter =
  (panes: readonly { x: number; w: number }[], look: Look): Painter =>
  (px, _w, h) => {
    const lean = Math.max(-46, Math.min(46, (look.hour - 12) * -9));
    for (let y = 0; y < h; y++) {
      for (const pane of panes) {
        const left = Math.round(pane.x + lean * (0.5 + y / h));
        // The patch ends in a few dotted lines instead of a hard edge.
        if (y < 3 || y >= h - 3) for (let x = y % 2; x < pane.w; x += 2) px('#ffffff', left + x, y, 1, 1);
        else px('#ffffff', left, y, pane.w, 1);
      }
    }
  };
