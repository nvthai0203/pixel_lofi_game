import Phaser from 'phaser';
import { NOTE_COLORS, OFFICE_AMBIENT, officeViewPainter } from '../art/office';
import { lastDays } from '../focus/history';
import { officeSounds, type Soundscape } from '../audio/soundscape';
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
  OFFICE_INTERACTABLES,
  OFFICE_LIGHTS,
  OFFICE_SEAT,
  OFFICE_SOLIDS,
  OFFICE_WINDOW,
  type OfficeInteractableId,
} from '../world/office';
import { DEPTH, InteriorScene, type Interior } from './InteriorScene';
import type { SceneOptions } from './WalkScene';

const F = OFFICE_FURNITURE;

const INTERIOR: Interior<OfficeInteractableId> = {
  floor: OFFICE_FLOOR,
  entrance: OFFICE_ENTRANCE,
  doormat: OFFICE_DOORMAT,
  window: OFFICE_WINDOW,
  panes: 4,
  sunTop: 110,
  view: officeViewPainter,
  furniture: [
    ['office-desk', F.leftDesk],
    ['office-own-desk', F.ownDesk],
    ['office-desk', F.rightDesk],
    ['chair', F.leftChair],
    ['chair', F.ownChair],
    ['chair', F.rightChair],
    ['printer', F.printer],
    ['vending', F.vending],
    ['cooler', F.cooler],
    ['meeting-table', F.meetingTable],
    ['beanbag', F.beanbag],
    ['plant', F.plant],
  ],
  solids: OFFICE_SOLIDS,
  interactables: OFFICE_INTERACTABLES,
  work: { id: 'desk', chair: F.ownChair, seat: OFFICE_SEAT, behind: BEHIND_OFFICE_CHAIR },
  treat: { id: 'soda', icon: 'can', spot: CAN_SPOT, on: F.ownDesk },
  ambient: OFFICE_AMBIENT,
  lights: OFFICE_LIGHTS,
};

export class OfficeScene extends InteriorScene<OfficeInteractableId> {
  protected override readonly seats = { beanbag: BEANBAG_SEAT };

  private notes: Phaser.GameObjects.Rectangle[] = [];

  constructor(options: SceneOptions) {
    super('office', options, INTERIOR);
  }

  override update(time: number, delta: number): void {
    super.update(time, delta);
    const [today] = lastDays(this.options.focus.state.history, new Date(), 1);
    this.notes.forEach((note, i) => note.setVisible(i < today!.sessions));
  }

  protected sounds(): Soundscape {
    return officeSounds();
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

  protected furnish(): void {
    this.notes = NOTE_SPOTS.map(({ x, y }, i) => {
      const color = Phaser.Display.Color.HexStringToColor(NOTE_COLORS[i % NOTE_COLORS.length]!).color;
      return this.add.rectangle(x, y, 6, 5, color).setOrigin(0).setDepth(DEPTH.wall);
    });
    COLLEAGUES_AT_DESKS.forEach((at, i) => {
      // Not in step with each other.
      this.addPerson(`colleague-${i}`, at, 'typing-idle').play({ key: `colleague-${i}-typing`, startFrame: i });
    });
    COLLEAGUES_IN_MEETING.forEach((at, i) => this.addPerson(`colleague-${i + 2}`, at, 'resting-idle'));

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
