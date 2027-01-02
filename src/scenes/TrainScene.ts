import Phaser from 'phaser';
import { glassArea } from '../art/room';
import { TRAIN_AMBIENT, trainSkyPainter } from '../art/train';
import { trainSounds, type Soundscape } from '../audio/soundscape';
import type { Look } from '../scenery/look';
import {
  ATTENDANT,
  BEHIND_TRAIN_CHAIR,
  BENCH_SEAT,
  PASSENGERS,
  READER,
  REMARKS,
  ROUTE_LINE,
  SLEEPER,
  TRAIN_DOORMAT,
  TRAIN_ENTRANCE,
  TRAIN_FLOOR,
  TRAIN_FURNITURE,
  TRAIN_INTERACTABLES,
  TRAIN_LIGHTS,
  TRAIN_RUG,
  TRAIN_SEAT,
  TRAIN_SOLIDS,
  TRAIN_WANDERERS,
  TRAIN_WINDOWS,
  TRAVELLER,
  type TrainInteractableId,
} from '../world/train';
import { TrainTrip } from '../world/trainTrip';
import { DEPTH, InteriorScene, type Interior } from './InteriorScene';
import { PassingView } from './PassingView';
import type { PlaceKey, SceneOptions } from './WalkScene';

const { table, ownChair, bench, luggage, seats, middleSeats, trolley } = TRAIN_FURNITURE;

const INTERIOR: Interior<TrainInteractableId> = {
  floor: TRAIN_FLOOR,
  entrance: TRAIN_ENTRANCE,
  doormat: TRAIN_DOORMAT,
  rugs: [TRAIN_RUG],
  windows: TRAIN_WINDOWS,
  sunTop: 104,
  view: trainSkyPainter,
  furniture: [
    ['train-table', table],
    ['train-chair', ownChair],
    ['train-bench', bench],
    ['train-luggage', luggage],
    ['train-seats', seats],
    ['train-seats', middleSeats],
    ['train-trolley', trolley],
  ],
  solids: TRAIN_SOLIDS,
  interactables: TRAIN_INTERACTABLES,
  bystanders: PASSENGERS,
  wanderers: TRAIN_WANDERERS,
  work: {
    table: {
      chair: ownChair,
      seat: TRAIN_SEAT,
      behind: BEHIND_TRAIN_CHAIR,
      table,
      treatSpot: { x: 177, y: 65 },
    },
  },
  treat: { id: 'coffee', icon: 'cup' },
  ambient: TRAIN_AMBIENT,
  lights: TRAIN_LIGHTS,
};

const ARRIVALS = {
  sea: 'Tàu đã tới ga Cát Vàng. Nghỉ một chút rồi nghe sóng nhé.',
  city: 'Tàu đã về tới ga phố. Nghỉ một chút nhé.',
};

/** The night train. A focus session takes it from the city to the sea, or back. */
export class TrainScene extends InteriorScene<TrainInteractableId> {
  protected override readonly seats = { bench: BENCH_SEAT };
  protected override readonly hasOwnPower = true;
  protected override readonly blackoutNews = 'Ngoài kia cúp điện rồi, chỉ còn đèn trên tàu.';
  private readonly trip = new TrainTrip();
  private view!: PassingView;
  /** Light that moves along the route on the wall. */
  private marker!: Phaser.GameObjects.Rectangle;
  /** What the traveller said last, until the player walks away. */
  private remark: string | null = null;
  private remarks = 0;

  constructor(options: SceneOptions) {
    super('train', options, INTERIOR);
  }

  override update(time: number, delta: number): void {
    super.update(time, delta);
    const { trip } = this;
    const event = trip.update(this.options.focus.state, delta);
    if (event === 'arrived') {
      const station = trip.station ?? 'city';
      this.options.diary.note(`trip:${station}`);
      this.options.notify(ARRIVALS[station]);
    }
    // Given up on the way: the train is back where it came from.
    if (event === 'cancelled') this.cameras.main.fadeIn(900, 0, 0, 0);
    this.view.show(trip.position, trip.length);
    this.marker.x = Math.round(ROUTE_LINE.x + (trip.position / trip.length) * ROUTE_LINE.w);
    if (this.nearby?.id !== 'traveller') this.remark = null;
  }

  protected sounds(look: Look): Soundscape {
    return trainSounds(look, this.trip.speed, this.trip.station);
  }

  protected override paintLook(look: Look): void {
    super.paintLook(look);
    this.view.paint(this.options.scenery.look);
  }

  protected override arrive(from: PlaceKey): void {
    this.trip.board();
    super.arrive(from);
  }

  protected labelFor(id: TrainInteractableId): string {
    switch (id) {
      case 'hanh':
        return this.talkLabel('hanh');
      case 'table':
        return this.workLabel;
      case 'bench':
        return 'Ngồi ngắm cảnh';
      case 'traveller':
        return this.remark ? `“${this.remark}”` : 'Bắt chuyện';
      case 'trolley':
        return this.treatLabel('coffee');
      case 'door':
        return this.trip.station === 'city' ? 'Ra phố' : 'Xuống tàu, về phố';
    }
  }

  protected use(id: TrainInteractableId): void {
    switch (id) {
      case 'hanh':
        this.talkTo('hanh', id);
        return;
      case 'table':
        this.options.focus.toggle();
        return;
      case 'bench':
        this.takeSeat(id);
        return;
      case 'traveller': {
        const lines = REMARKS[this.trip.landscape];
        this.remark = lines[this.remarks++ % lines.length]!;
        return;
      }
      case 'trolley':
        this.buyTreat('coffee', 'cup', trolley);
        return;
      case 'door':
        this.leaveTo('street');
        return;
    }
  }

  protected furnish(): void {
    const glass = TRAIN_WINDOWS.map(glassArea);
    this.view = new PassingView(
      this,
      glass.map((_, i) => `train-view-${i}`),
      glass,
      DEPTH.effects,
    );
    this.marker = this.add.rectangle(ROUTE_LINE.x, ROUTE_LINE.y, 3, 3, 0xfff0a8).setDepth(DEPTH.effects);
    this.tweens.add({ targets: this.marker, alpha: 0.35, duration: 900, yoyo: true, repeat: -1 });

    this.addPerson('sleeper', SLEEPER, 'resting-idle').setDepth(bench.y + bench.h + 1);
    this.addPerson('friend-1', READER, 'up-idle');
    this.addPerson('friend-0', TRAVELLER, 'up-idle');
    this.addNeighbour('hanh', 'attendant', ATTENDANT);
    this.time.addEvent({
      delay: 3600,
      loop: true,
      callback: () => this.floatUp('snore', { x: SLEEPER.x, y: SLEEPER.y - 26, w: 10, h: 0 }, 2),
    });
    this.time.addEvent({
      delay: 2100,
      loop: true,
      callback: () => this.floatUp('steam', { x: trolley.x + 9, y: trolley.y - 2, w: 0, h: 0 }, 1),
    });
  }
}
