import Phaser from 'phaser';
import type { DecorItem } from '../decor/Decor';
import { blockedArea, type Decoration, type DecorationId } from '../world/decorations';
import type { Rect } from '../world/geometry';
import type { Light } from '../world/room';

interface Piece {
  objects: Phaser.GameObjects.Image[];
  body: Phaser.Physics.Arcade.StaticBody | null;
  visible: boolean;
}

/** Shows the unlocked decorations in the room, each with its collision and its light. */
export class DecorLayer {
  /** Collision areas of all decorations. Those not in the room are switched off. */
  readonly zones: Phaser.GameObjects.Zone[] = [];
  /** Floor areas blocked by the decorations now in the room. */
  blocked: Rect[] = [];
  lights: Light[] = [];

  private readonly scene: Phaser.Scene;
  private readonly pieces = new Map<DecorationId, Piece>();

  constructor(scene: Phaser.Scene, items: readonly DecorItem[], depth: { rug: number; wall: number }) {
    this.scene = scene;
    for (const { decoration } of items) this.pieces.set(decoration.id, this.createPiece(decoration, depth));
  }

  /** The picture of something that moves, or null while it is not in the room. */
  find(id: DecorationId): Phaser.GameObjects.Image | null {
    const piece = this.pieces.get(id);
    return piece?.visible ? piece.objects[0]! : null;
  }

  /** Brings the room in line with `items`. Returns the decorations that just appeared. */
  sync(items: readonly DecorItem[]): Decoration[] {
    const shown = items.filter((item) => item.visible).map((item) => item.decoration);
    this.blocked = shown.flatMap((d) => blockedArea(d) ?? []);
    this.lights = shown.flatMap((d) => d.light ?? []);

    const appeared: Decoration[] = [];
    for (const { decoration, visible } of items) {
      const piece = this.pieces.get(decoration.id)!;
      if (visible && !piece.visible) appeared.push(decoration);
      piece.visible = visible;
      for (const object of piece.objects) object.setVisible(visible);
      if (piece.body) piece.body.enable = visible;
    }
    return appeared;
  }

  private createPiece(d: Decoration, depth: { rug: number; wall: number }): Piece {
    const at = d.layer === 'floor' ? (d.baseY ?? d.y + d.h) : depth[d.layer];
    const objects = [this.scene.add.image(d.x, d.y, d.id).setOrigin(0).setDepth(at)];
    if (d.id === 'aquarium') objects.push(this.fish(d, 5, 8, 2600), this.fish(d, 11, 5, 3700));

    const area = blockedArea(d);
    let body: Piece['body'] = null;
    if (area) {
      const zone = this.scene.add.zone(area.x + area.w / 2, area.y + area.h / 2, area.w, area.h);
      this.scene.physics.add.existing(zone, true);
      this.zones.push(zone);
      body = zone.body as Phaser.Physics.Arcade.StaticBody;
    }
    return { objects, body, visible: false };
  }

  /** A fish that swims from one side of the tank to the other and back. */
  private fish(tank: Decoration, fromLeft: number, fromTop: number, duration: number): Phaser.GameObjects.Image {
    const fish = this.scene.add.image(tank.x + fromLeft, tank.y + fromTop, 'fish').setOrigin(0);
    fish.setDepth(tank.y + tank.h + 0.1);
    this.scene.tweens.add({
      targets: fish,
      x: tank.x + tank.w - fish.width - 3,
      duration,
      ease: 'Sine.easeInOut',
      yoyo: true,
      repeat: -1,
      onYoyo: () => fish.setFlipX(true),
      onRepeat: () => fish.setFlipX(false),
    });
    return fish;
  }
}
