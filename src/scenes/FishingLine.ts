import Phaser from 'phaser';
import type { Fishing } from '../fishing/Fishing';
import { BOBBER_SPOT, FISHING_ROD } from '../world/street';

/** In front of the river, which is part of the street's picture, and behind everyone on the pavement. */
const DEPTH = 1;
/** Where the line leaves the rod. */
const TIP = { x: FISHING_ROD.x + FISHING_ROD.w - 2, y: FISHING_ROD.y };

/** The rod at the railing with its line and bobber, while it is cast. */
export class FishingLine {
  private readonly rod: Phaser.GameObjects.Image;
  private readonly line: Phaser.GameObjects.Rectangle;
  private readonly bobber: Phaser.GameObjects.Image;
  private readonly ripple: Phaser.GameObjects.Rectangle;
  private readonly bite: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, glowDepth: number) {
    this.ripple = scene.add.rectangle(0, 0, 7, 1, 0xd9ecff, 0.7).setOrigin(0.5, 0).setDepth(DEPTH);
    this.line = scene.add.rectangle(TIP.x, TIP.y, 1, 1, 0xf4f0ff, 0.8).setOrigin(0).setDepth(DEPTH);
    this.bobber = scene.add.image(BOBBER_SPOT.x, BOBBER_SPOT.y, 'bobber').setOrigin(1 / 3, 0).setDepth(DEPTH);
    this.rod = scene.add.image(FISHING_ROD.x, FISHING_ROD.y, 'fishing-rod').setOrigin(0).setDepth(DEPTH);
    this.bite = scene.add.image(BOBBER_SPOT.x, 0, 'bite').setDepth(glowDepth);
  }

  /** The bobber rocks on the waves, and is pulled under once there is a fish. */
  update(time: number, { isCast, hasBite }: Fishing): void {
    for (const part of [this.rod, this.line, this.bobber]) part.setVisible(isCast);
    this.bite.setVisible(hasBite);
    this.ripple.setVisible(isCast);
    if (!isCast) return;
    const pulled = hasBite && time % 900 < 450;
    const sink = pulled ? 2 : Math.sin(time / 700) > 0 ? 1 : 0;
    const y = BOBBER_SPOT.y + sink;
    this.bobber.setY(y);
    this.line.setSize(1, y - TIP.y);
    this.ripple.setPosition(BOBBER_SPOT.x, BOBBER_SPOT.y + 3).setSize(pulled ? 11 : 7, 1);
    this.bite.setY(BOBBER_SPOT.y - 22 - (pulled ? 1 : 0));
  }
}
