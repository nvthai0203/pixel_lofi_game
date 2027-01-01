import Phaser from 'phaser';
import type { Point } from '../world/geometry';
import type { Player } from './Player';

const ARRIVE_MS = 950;
const WAIT_MS = 200;
const RIDE_SPEED = 300;
const LEAVE_MS = 1300;
const STEP_SPEED = 62;
/** How far the bus starts and ends outside the picture. */
const OUTSIDE = 70;
/** Passengers stand this far behind the bus's near side, where it hides them and their umbrella. */
const ABOARD = 8;

interface Trip {
  from: Point;
  to: Point;
  /** Where the wheels touch the road. */
  laneY: number;
  glowDepth: number;
  /** How bright its lights are, 0..1. */
  lamps: number;
  onDone: () => void;
}

/** A bus comes, the player gets on behind it, rides along and gets off at the other stop. */
export class BusRide {
  /** Is destroyed when it has left. */
  readonly bus: Phaser.GameObjects.Image;
  private readonly player: Player;
  private readonly parts: { image: Phaser.GameObjects.Image; offset: number }[];
  private readonly tweens: Phaser.Tweens.TweenChain;

  constructor(scene: Phaser.Scene, player: Player, { from, to, laneY, glowDepth, lamps, onDone }: Trip) {
    this.player = player;
    const left = to.x < from.x;
    const image = (key: string, y: number, depth: number) =>
      scene.add.image(0, y, key).setOrigin(0.5, 1).setFlipX(left).setDepth(depth);
    const bus = image('bus', laneY, laneY);
    const beam = image('headlight', laneY - 1, glowDepth).setBlendMode(Phaser.BlendModes.ADD).setAlpha(lamps);
    this.bus = bus;
    this.parts = [
      { image: bus, offset: 0 },
      { image: image('bus-lights', laneY, glowDepth).setAlpha(lamps), offset: 0 },
      { image: beam, offset: ((bus.width + beam.width) / 2 - 2) * (left ? -1 : 1) },
    ];

    const view = scene.cameras.main.worldView;
    const at = { x: left ? view.right + OUTSIDE : view.x - OUTSIDE };
    const drive = () => {
      for (const part of this.parts) part.image.x = Math.round(at.x) + part.offset;
    };
    drive();

    const aboardY = laneY - ABOARD;
    const steps = (distance: number) => (distance / STEP_SPEED) * 1000;
    this.tweens = scene.tweens.chain({
      tweens: [
        { targets: at, x: from.x, duration: ARRIVE_MS, ease: 'Quad.out', onUpdate: drive },
        {
          targets: player,
          x: from.x,
          y: aboardY,
          duration: steps(aboardY - from.y),
          onStart: () => {
            // The road is outside the player's floor.
            player.body.enable = false;
            player.walk({ x: 0, y: 1 });
          },
          onComplete: () => player.walk({ x: 0, y: 0 }),
        },
        {
          targets: at,
          x: to.x,
          delay: WAIT_MS,
          duration: (Math.abs(to.x - from.x) / RIDE_SPEED) * 1000,
          ease: 'Sine.inOut',
          onUpdate: () => {
            drive();
            player.x = Math.round(at.x);
          },
        },
        {
          targets: player,
          y: to.y,
          delay: WAIT_MS,
          duration: steps(aboardY - to.y),
          onStart: () => player.walk({ x: 0, y: -1 }),
          onComplete: () => {
            this.letGo(to);
            onDone();
          },
        },
        {
          targets: at,
          x: to.x + (left ? -1 : 1) * 420,
          duration: LEAVE_MS,
          ease: 'Quad.in',
          onUpdate: drive,
          onComplete: () => this.removeBus(),
        },
      ],
    });
  }

  /** Ends the ride at once, wherever it is. */
  cancel(): void {
    this.tweens.destroy();
    this.removeBus();
    this.letGo(this.player);
  }

  private letGo({ x, y }: Point): void {
    this.player.body.enable = true;
    this.player.body.reset(x, y);
  }

  private removeBus(): void {
    for (const { image } of this.parts) image.destroy();
  }
}
