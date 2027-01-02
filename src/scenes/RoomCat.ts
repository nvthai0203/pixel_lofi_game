import Phaser from 'phaser';
import { choosePlan, rollSpot, strollSpot, type CatPlan } from '../pets/catPlans';
import { distance, type Point, type Rect } from '../world/geometry';
import type { WalkMap } from '../world/path';
import type { CatPerch } from '../world/room';

const SPEED = 34;
const JUMP_MS = 420;
const JUMP_HEIGHT = 12;
/** How close the player's feet come before a cat on the floor makes way. */
const PERSONAL_SPACE: Point = { x: 11, y: 6 };

/** Textures, and the key of the walking animation. */
export interface CatSkin {
  lie: string;
  sit: string;
  walk: string;
}

/** What the cat knows about the room. */
export interface CatWorld {
  floor: Rect;
  /** The floor as it is now: decorations come and go. */
  map: () => WalkMap;
  /** Spots to keep clear, where the player stands to use something. */
  avoid: readonly Point[];
  /** Somebody is sitting at the desk, working. */
  working: () => boolean;
  /** Where the yarn lies, or null when there is none. */
  yarn: () => Point | null;
  rollYarn: (to: Point) => void;
}

type Pose = 'lie' | 'sit' | 'stand';
type Step =
  | { kind: 'walk'; to: () => Point | null }
  | { kind: 'jump'; to: CatPerch | null }
  | { kind: 'pose'; pose: Pose; ms: number }
  | { kind: 'do'; run: () => void };

const seconds = (from: number, to: number) => Phaser.Math.Between(from * 1000, to * 1000);

/** A cat that lives in the room and does as it likes, one plan after the other. */
export class RoomCat extends Phaser.GameObjects.Sprite {
  private readonly skin: CatSkin;
  private readonly world: CatWorld;
  private readonly bed: CatPerch;
  /** Only the cat that likes company has a place there. */
  private readonly desk: CatPerch | null;

  private plan: CatPlan = 'sleep';
  private steps: Step[] = [];
  /** Time spent on the current step, and the way still to go while walking. */
  private elapsed = 0;
  private path: Point[] | null = null;
  private perch: CatPerch | null;
  private jumpFrom: Point | null = null;
  /** On the floor where the cat stands, or below the place it is lying on. */
  private ground: Point;
  private pauseMs = 0;
  /** The player stands right where the cat is. */
  private crowded = false;
  private wasWorking = false;
  /** Until the cat joins the player who just sat down to work. */
  private joinMs = Infinity;

  constructor(scene: Phaser.Scene, skin: CatSkin, world: CatWorld, places: { bed: CatPerch; desk?: CatPerch }) {
    super(scene, places.bed.at.x, places.bed.at.y, skin.lie);
    this.skin = skin;
    this.world = world;
    this.bed = places.bed;
    this.desk = places.desk ?? null;
    this.perch = this.bed;
    this.ground = this.bed.below;
    this.setOrigin(0.5, 1).setDepth(this.bed.depth);
    scene.add.existing(this);
    this.steps = [{ kind: 'pose', pose: 'lie', ms: seconds(12, 30) }];
  }

  get asleep(): boolean {
    const step = this.steps[0];
    return step?.kind === 'pose' && step.pose === 'lie' && this.elapsed > 2000;
  }

  /** The place of its picture. */
  get area(): Rect {
    return { x: this.x - this.width / 2, y: this.y - this.height, w: this.width, h: this.height };
  }

  /** Where the player goes to reach the cat. */
  get anchor(): Point {
    return this.ground;
  }

  live(delta: number, player: Point): void {
    const working = this.world.working();
    if (working && !this.wasWorking) this.joinMs = seconds(6, 16);
    this.wasWorking = working;
    this.joinMs -= delta;
    this.crowded = !this.perch?.raised && this.isCrowded(player);

    // Better to make way than to wait under somebody's feet.
    if (this.crowded) this.pauseMs = 0;
    if (!this.jumpFrom) {
      if (working && this.desk && this.joinMs <= 0) {
        this.joinMs = Infinity;
        if (this.perch !== this.desk) this.start('desk');
      } else if (!working && this.desk && this.perch === this.desk) {
        this.start('wander');
      } else if (this.crowded && this.steps[0]?.kind === 'pose') {
        this.start('wander', player);
      }
    }
    if (this.steps.length === 0) this.start(this.nextPlan());
    this.step(delta);
  }

  /** Waits for the player who is coming to pet it. */
  waitHere(): void {
    this.pauseMs = 1500;
  }

  /** Goes to the bowl, which stands in front of its bed, and has a nap afterwards. */
  eat(): void {
    if (this.jumpFrom) return;
    this.plan = 'sleep';
    this.begin([...this.goTo(this.bed), { kind: 'pose', pose: 'stand', ms: 5000 }, this.nap()]);
  }

  /** Brings something to `spot` and waits there to be praised. False if the cat would rather stay where it is. */
  bring(spot: Point, putDown: () => void): boolean {
    if (this.jumpFrom || (this.world.working() && this.perch === this.desk)) return false;
    this.plan = 'wander';
    this.begin([
      ...this.getDown(),
      { kind: 'walk', to: () => this.world.map().nearestFree(spot) },
      {
        kind: 'do',
        run: () => {
          this.setFlipX(true);
          putDown();
        },
      },
      { kind: 'pose', pose: 'sit', ms: seconds(25, 40) },
    ]);
    return true;
  }

  /** The furniture changed. */
  reroute(): void {
    this.path = null;
    if (this.perch || this.jumpFrom || this.world.map().isFree(this)) return;
    const spot = this.world.map().nearestFree(this);
    this.setPosition(spot.x, spot.y);
  }

  private nextPlan(): CatPlan {
    const company = this.desk !== null && this.world.working();
    return choosePlan({ company, toy: this.world.yarn() !== null, last: this.plan });
  }

  /** Begins something new, away from `crowd` if someone stands in the way. */
  private start(plan: CatPlan, crowd?: Point): void {
    this.plan = plan;
    switch (plan) {
      case 'sleep':
        this.begin([...this.goTo(this.bed), this.nap()]);
        return;
      case 'desk':
        this.begin([
          ...this.goTo(this.desk!),
          { kind: 'pose', pose: 'sit', ms: seconds(5, 9) },
          { kind: 'pose', pose: 'lie', ms: seconds(120, 300) },
        ]);
        return;
      case 'wander': {
        const stroll = (): Step[] => [
          { kind: 'walk', to: () => this.strollTarget(crowd) },
          { kind: 'pose', pose: 'sit', ms: seconds(4, 11) },
        ];
        this.begin([...this.getDown(), ...stroll(), ...stroll()]);
        return;
      }
      case 'play': {
        const chase = (): Step[] => [
          { kind: 'walk', to: () => this.besideYarn() },
          { kind: 'do', run: () => this.batYarn() },
          { kind: 'pose', pose: 'stand', ms: seconds(0.4, 1.1) },
        ];
        const rounds = Phaser.Math.Between(3, 6);
        this.begin([
          ...this.getDown(),
          ...Array.from({ length: rounds }, chase).flat(),
          { kind: 'walk', to: () => this.besideYarn() },
          { kind: 'pose', pose: 'sit', ms: seconds(4, 9) },
        ]);
      }
    }
  }

  private begin(steps: Step[]): void {
    this.steps = steps;
    this.elapsed = 0;
    this.path = null;
    this.pauseMs = 0;
  }

  private nap(): Step {
    return { kind: 'pose', pose: 'lie', ms: seconds(40, 110) };
  }

  private getDown(): Step[] {
    return this.perch?.raised ? [{ kind: 'jump', to: null }] : [];
  }

  private goTo(perch: CatPerch): Step[] {
    if (this.perch === perch) return [];
    return [...this.getDown(), { kind: 'walk', to: () => perch.below }, { kind: 'jump', to: perch }];
  }

  private step(delta: number): void {
    const step = this.steps[0]!;
    this.elapsed += delta;
    switch (step.kind) {
      case 'walk':
        if (this.pauseMs > 0) {
          this.pauseMs -= delta;
          this.pose('sit');
          return;
        }
        if (!this.path) {
          const to = step.to();
          this.path = to ? this.world.map().findPath(this, to) : [];
          this.perch = null;
        }
        this.advance((SPEED * delta) / 1000);
        if (this.path.length === 0) this.nextStep();
        return;
      case 'jump':
        this.jump(step.to);
        return;
      case 'pose':
        this.pose(step.pose);
        if (this.elapsed >= step.ms) this.nextStep();
        return;
      case 'do':
        step.run();
        this.nextStep();
    }
  }

  private nextStep(): void {
    this.steps.shift();
    this.elapsed = 0;
    this.path = null;
  }

  private pose(pose: Pose): void {
    this.anims.stop();
    this.setTexture(pose === 'stand' ? `${this.skin.walk}-0` : this.skin[pose]);
    // The bowl is on the left of the bed.
    if (this.perch) this.setFlipX(false);
  }

  private advance(length: number): void {
    const path = this.path!;
    if (path.length > 0) this.anims.play(this.skin.walk, true);
    let left = length;
    for (let next = path[0]; next && left > 0; next = path[0]) {
      const d = distance(this, next);
      const share = d > left ? left / d : 1;
      // The picture looks to the left.
      if (Math.abs(next.x - this.x) > 0.5) this.setFlipX(next.x > this.x);
      this.setPosition(this.x + (next.x - this.x) * share, this.y + (next.y - this.y) * share);
      if (share === 1) path.shift();
      left -= d;
    }
    this.ground = { x: this.x, y: this.y };
    this.setDepth(this.y);
  }

  /** Onto a place, or down from the one the cat is on. A place on the floor takes no jump. */
  private jump(to: CatPerch | null): void {
    const target = to ? to.at : this.ground;
    if (to && !to.raised) {
      this.land(to);
      return;
    }
    if (!this.jumpFrom) {
      this.jumpFrom = { x: this.x, y: this.y };
      this.anims.stop();
      this.setTexture(`${this.skin.walk}-0`).setFlipX(target.x > this.x);
      this.setDepth(Math.max(this.y, target.y));
    }
    const from = this.jumpFrom;
    const t = Math.min(1, this.elapsed / JUMP_MS);
    this.setPosition(
      from.x + (target.x - from.x) * t,
      from.y + (target.y - from.y) * t - Math.sin(t * Math.PI) * JUMP_HEIGHT,
    );
    if (t === 1) this.land(to);
  }

  private land(perch: CatPerch | null): void {
    this.jumpFrom = null;
    this.perch = perch;
    if (perch) {
      this.ground = perch.below;
      this.setPosition(perch.at.x, perch.at.y).setDepth(perch.depth);
    } else {
      this.setDepth(this.y);
    }
    this.nextStep();
  }

  private isCrowded(player: Point): boolean {
    return Math.abs(player.x - this.x) < PERSONAL_SPACE.x && Math.abs(player.y - this.y) < PERSONAL_SPACE.y;
  }

  private strollTarget(crowd?: Point): Point | null {
    const { map, floor, avoid } = this.world;
    return strollSpot(map(), floor, crowd ? [...avoid, crowd] : avoid);
  }

  /** On the side of the yarn the cat comes from. */
  private besideYarn(): Point | null {
    const yarn = this.world.yarn();
    return yarn && { x: yarn.x + (this.x < yarn.x ? -11 : 11), y: yarn.y };
  }

  private batYarn(): void {
    const yarn = this.world.yarn();
    const to = yarn && rollSpot(this.world.map(), yarn);
    if (!to) return;
    this.setFlipX(to.x > this.x);
    this.world.rollYarn(to);
  }
}
