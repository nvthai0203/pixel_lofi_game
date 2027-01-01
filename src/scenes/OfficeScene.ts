import Phaser from 'phaser';
import { NOTE_COLORS, OFFICE_AMBIENT, officeViewPainter } from '../art/office';
import { daylight, glassArea, indoorAmbient } from '../art/room';
import { lastDays } from '../focus/history';
import { officeSounds, type Soundscape } from '../audio/soundscape';
import type { Look } from '../scenery/look';
import type { Point } from '../world/geometry';
import {
  BEANBAG_SEAT,
  BEHIND_OFFICE_CHAIR,
  CAN_SPOT,
  COLLEAGUES_AT_DESKS,
  COLLEAGUES_IN_MEETING,
  NOTE_SPOTS,
  OFFICE_DOORMAT,
  OFFICE_ENTRANCE,
  OFFICE_FLOOR,
  OFFICE_FURNITURE,
  OFFICE_FURNITURE_IDS,
  OFFICE_INTERACTABLES,
  OFFICE_LIGHTS,
  OFFICE_SEAT,
  OFFICE_SOLIDS,
  OFFICE_WINDOW,
  type OfficeFurnitureId,
  type OfficeInteractableId,
} from '../world/office';
import { WalkMap } from '../world/path';
import { repaint } from './repaint';
import { Sunshine } from './Sunshine';
import type { PlaceKey, SceneOptions } from './WalkScene';
import { WindowRain } from './WindowRain';
import { WorkScene } from './WorkScene';

/** As in the room: standing things use the y of their base as depth. */
const DEPTH = { backdrop: -10, view: -9, rain: -8, wall: -7, rug: -6, light: 1000, effects: 1001 };

const TEXTURES: Record<OfficeFurnitureId, string> = {
  leftDesk: 'office-desk',
  ownDesk: 'office-own-desk',
  rightDesk: 'office-desk',
  leftChair: 'chair',
  ownChair: 'chair',
  rightChair: 'chair',
  printer: 'printer',
  vending: 'vending',
  cooler: 'cooler',
  meetingTable: 'meeting-table',
  beanbag: 'beanbag',
  plant: 'plant',
};

const SUNNY_PANES = [17, 63, 109, 155].map((x) => ({ x, w: 42 }));

export class OfficeScene extends WorkScene<OfficeInteractableId> {
  protected readonly walkMap = new WalkMap(OFFICE_FLOOR, OFFICE_SOLIDS);
  protected readonly interactables = OFFICE_INTERACTABLES;
  protected readonly entranceFacing = 'up';
  protected readonly effectsDepth = DEPTH.effects;
  protected readonly workSeat = OFFICE_SEAT;
  protected readonly behindChair = BEHIND_OFFICE_CHAIR;
  protected override readonly seats = { beanbag: BEANBAG_SEAT };

  private rain!: WindowRain;
  private sunshine!: Sunshine;
  /** The player's drink, on the desk until a session is finished. */
  private can!: Phaser.GameObjects.Image;
  private notes: Phaser.GameObjects.Rectangle[] = [];

  constructor(options: SceneOptions) {
    super('office', options);
  }

  create({ from }: { from: PlaceKey }): void {
    this.createOffice();
    this.createPlayer(OFFICE_ENTRANCE, OFFICE_FLOOR);
    const solids = OFFICE_SOLIDS.map((solid) => this.addSolid(solid));
    this.chairBody = solids[OFFICE_FURNITURE_IDS.indexOf('ownChair')]!.body as Phaser.Physics.Arcade.StaticBody;
    this.physics.add.collider(this.player, solids);
    this.unlockMusicOn(['desk']);
    this.arrive(from);
  }

  override update(time: number, delta: number): void {
    super.update(time, delta);
    this.rain.update(delta, this.options.scenery.look.raining);
    this.sunshine.update(time, delta);
    this.can.setVisible(this.options.wallet.treat === 'soda');
    const [today] = lastDays(this.options.focus.state.history, new Date(), 1);
    this.notes.forEach((note, i) => note.setVisible(i < today!.sessions));
  }

  protected sounds(): Soundscape {
    return officeSounds();
  }

  protected paintLook(look: Look): void {
    repaint(this, 'office-view', officeViewPainter(look));
    this.sunshine.paint(look);
    this.paintLight('office-light', indoorAmbient(OFFICE_AMBIENT, look), [...OFFICE_LIGHTS, daylight(106, look)]);
  }

  protected entranceFrom(): Point {
    return OFFICE_ENTRANCE;
  }

  protected labelFor(id: OfficeInteractableId): string {
    switch (id) {
      case 'desk':
        return this.workLabel;
      case 'board':
        return 'Xem việc hôm nay';
      case 'vending':
        return this.treatLabel('soda');
      case 'team':
        return 'Chào đồng nghiệp';
      case 'beanbag':
        return 'Ngồi nghỉ';
      case 'door':
        return 'Ra phố';
    }
  }

  protected use(id: OfficeInteractableId): void {
    switch (id) {
      case 'desk':
        this.options.focus.toggle();
        return;
      case 'board':
        this.options.openTasks();
        return;
      case 'vending':
        this.buyTreat('soda', 'can', { x: this.player.x, y: this.player.y - 32, w: 0, h: 0 });
        return;
      case 'team':
        for (const { x, y } of COLLEAGUES_IN_MEETING) this.floatUp('bubble', { x, y: y - 30, w: 0, h: 0 }, 1);
        return;
      case 'beanbag':
        this.takeSeat(id);
        return;
      case 'door':
        this.leaveTo('street');
        return;
    }
  }

  private createOffice(): void {
    const glass = glassArea(OFFICE_WINDOW);
    this.addImage('office', { x: 0, y: 0 }, DEPTH.backdrop);
    this.addImage('office-view', glass, DEPTH.view);
    this.rain = new WindowRain(this, glass, DEPTH.rain, 40, this.options.scenery.look.raining);
    this.addImage('office-window', OFFICE_WINDOW, DEPTH.wall);
    this.addImage('doormat', OFFICE_DOORMAT, DEPTH.rug);
    for (const id of OFFICE_FURNITURE_IDS) {
      const item = OFFICE_FURNITURE[id];
      this.addImage(TEXTURES[id], item, item.y + item.h);
    }
    const { ownDesk } = OFFICE_FURNITURE;
    this.can = this.addImage('can', CAN_SPOT, ownDesk.y + ownDesk.h + 0.1);
    this.notes = NOTE_SPOTS.map(({ x, y }, i) => {
      const color = Phaser.Display.Color.HexStringToColor(NOTE_COLORS[i % NOTE_COLORS.length]!).color;
      return this.add.rectangle(x, y, 6, 5, color).setOrigin(0).setDepth(DEPTH.wall);
    });
    COLLEAGUES_AT_DESKS.forEach((at, i) => {
      // Not in step with each other.
      this.addPerson(`colleague-${i}`, at, 'typing-idle').play({ key: `colleague-${i}-typing`, startFrame: i });
    });
    COLLEAGUES_IN_MEETING.forEach((at, i) => this.addPerson(`colleague-${i + 2}`, at, 'resting-idle'));
    this.addLight('office-light', DEPTH.light);
    this.sunshine = new Sunshine(this, SUNNY_PANES, 110, { floor: DEPTH.rug + 0.5, air: DEPTH.effects });

    // The two at the table keep talking, one after the other.
    let speaker = 0;
    this.time.addEvent({
      delay: 3400,
      loop: true,
      callback: () => {
        const { x, y } = COLLEAGUES_IN_MEETING[speaker++ % COLLEAGUES_IN_MEETING.length]!;
        this.floatUp('bubble', { x, y: y - 30, w: 0, h: 0 }, 0);
      },
    });
  }
}
