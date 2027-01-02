import Phaser from 'phaser';
import { paintConstellationLines, scopeSkyPainter } from '../art/roof';
import { paint } from '../art/room';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import type { Season } from '../scenery/calendar';
import { constellationAt, SCOPE_RADIUS, SKY_MAP, type Constellation, type ConstellationId } from '../stars/constellations';
import { withLength, type Point } from '../world/geometry';
import { repaint } from './repaint';

/** In pixels per second. */
const TURN_SPEED = 75;
/** How long a constellation has to stay in the middle. */
const HOLD_MS = 600;

/** The view through the telescope, over the whole picture. Turned with the keys, the stick or a finger. */
export class StarScope {
  private readonly scene: Phaser.Scene;
  private readonly sky: Phaser.GameObjects.Image;
  private readonly lines: Phaser.GameObjects.Image;
  private readonly frame: Phaser.GameObjects.Image;
  private readonly onSeen: (constellation: Constellation) => void;
  /** What the middle of the picture shows, on the map of the sky. */
  private middle: Point = { x: SKY_MAP.w / 2, y: SKY_MAP.h / 2 };
  private season: Season = 'spring';
  private aimed: Constellation | null = null;
  private heldMs = 0;
  /** Joined up since the telescope was opened, or earlier. */
  private readonly joined = new Set<ConstellationId>();

  constructor(scene: Phaser.Scene, depth: number, onSeen: (constellation: Constellation) => void) {
    this.scene = scene;
    this.onSeen = onSeen;
    const layer = (key: string, above: number) =>
      scene.add.image(0, 0, key).setOrigin(0).setScrollFactor(0).setDepth(depth + above).setVisible(false);
    this.sky = layer('scope-sky', 0);
    this.lines = layer('scope-lines', 1);
    this.frame = layer('scope-frame', 2);
  }

  get isOpen(): boolean {
    return this.frame.visible;
  }

  open(season: Season, found: readonly ConstellationId[]): void {
    this.season = season;
    this.aimed = null;
    this.joined.clear();
    for (const id of found) this.joined.add(id);
    repaint(this.scene, 'scope-sky', scopeSkyPainter(season));
    this.show(true);
    this.place();
  }

  close(): void {
    this.show(false);
  }

  /** Moves the sky along with a finger. */
  drag(dx: number, dy: number): void {
    this.turn(-dx, -dy);
  }

  update(delta: number, direction: Point | null): void {
    if (direction) {
      const step = withLength(direction, (TURN_SPEED * delta) / 1000);
      this.turn(step.x, step.y);
    }
    const aimed = constellationAt(this.middle, this.season);
    if (aimed !== this.aimed) {
      this.aimed = aimed;
      this.heldMs = 0;
      this.drawLines();
    }
    if (!aimed || this.heldMs >= HOLD_MS) return;
    this.heldMs += delta;
    if (this.heldMs < HOLD_MS) return;
    this.joined.add(aimed.id);
    this.drawLines();
    this.onSeen(aimed);
  }

  private show(visible: boolean): void {
    for (const layer of [this.sky, this.lines, this.frame]) layer.setVisible(visible);
  }

  private turn(dx: number, dy: number): void {
    const { Clamp } = Phaser.Math;
    this.middle = {
      x: Clamp(this.middle.x + dx, SCOPE_RADIUS, SKY_MAP.w - SCOPE_RADIUS),
      y: Clamp(this.middle.y + dy, SCOPE_RADIUS, SKY_MAP.h - SCOPE_RADIUS),
    };
    this.place();
  }

  private place(): void {
    // On upright phones the picture is narrower than the frame.
    const x = Math.round(this.scene.cameras.main.width / 2);
    const y = GAME_HEIGHT / 2;
    for (const layer of [this.sky, this.lines]) {
      layer.setPosition(x - Math.round(this.middle.x), y - Math.round(this.middle.y));
    }
    this.frame.setPosition(x - GAME_WIDTH / 2, 0);
  }

  /** Only of the constellation in the middle, so that the others can still be recognised by their stars. */
  private drawLines(): void {
    const texture = this.scene.textures.get('scope-lines') as Phaser.Textures.CanvasTexture;
    texture.context.clearRect(0, 0, SKY_MAP.w, SKY_MAP.h);
    const { aimed } = this;
    if (aimed && this.joined.has(aimed.id)) {
      paint(texture.context, (px) => paintConstellationLines(px, aimed), SKY_MAP.w, SKY_MAP.h);
    }
    texture.refresh();
  }
}
