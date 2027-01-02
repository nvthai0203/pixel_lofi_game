import Phaser from 'phaser';
import { NOTE_COLORS, OFFICE_AMBIENT, officeViewPainter } from '../art/office';
import { lastDays } from '../focus/history';
import { officeSounds, type Soundscape } from '../audio/soundscape';
import {
  BALL_PATH,
  BEANBAG_SEAT,
  BEHIND_OFFICE_CHAIR,
  BEHIND_QUIET_CHAIR,
  BOARD_TABLE,
  CAN_SPOT,
  COLLEAGUES_AT_BOARD,
  COLLEAGUES_AT_DESKS,
  COLLEAGUES_IN_MEETING,
  NOTE_SPOTS,
  OFFICE_CROWD,
  OFFICE_DOORMAT,
  OFFICE_ENTRANCE,
  OFFICE_FLOOR,
  OFFICE_FURNITURE,
  OFFICE_INTERACTABLES,
  OFFICE_LIGHTS,
  OFFICE_SEAT,
  OFFICE_SOFA_SEAT,
  OFFICE_SOLIDS,
  OFFICE_WIDTH,
  OFFICE_WINDOWS,
  PING_PONG_PARTNER,
  PING_PONG_SPOT,
  PRESENTER,
  QUIET_CAN_SPOT,
  QUIET_SEAT,
  ROBOT_PATH,
  KITCHEN_TALK,
  OFFICE_WANDERERS,
  type OfficeInteractableId,
} from '../world/office';
import { distance } from '../world/geometry';
import { DEPTH, InteriorScene, type Interior } from './InteriorScene';
import type { SceneOptions } from './WalkScene';

const F = OFFICE_FURNITURE;

const INTERIOR: Interior<OfficeInteractableId> = {
  floor: OFFICE_FLOOR,
  entrance: OFFICE_ENTRANCE,
  doormat: OFFICE_DOORMAT,
  width: OFFICE_WIDTH,
  windows: OFFICE_WINDOWS,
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
    ['board-table', F.sharedTable],
    ['beanbag', F.beanbag],
    ['plant', F.plant],
    ['board-table', { ...BOARD_TABLE, footprint: 0 }],
    ['glass-room', F.glassRoom],
    ['office-kitchen', F.kitchen],
    ['office-own-desk', F.quietDesk],
    ['chair', F.quietChair],
    ['plant', F.cornerPlant],
    ['office-sofa', F.sofa],
    ['plant', F.sofaPlant],
    ['ping-pong', F.pingPong],
  ],
  solids: OFFICE_SOLIDS,
  interactables: OFFICE_INTERACTABLES,
  bystanders: OFFICE_CROWD,
  wanderers: OFFICE_WANDERERS,
  work: {
    desk: { chair: F.ownChair, seat: OFFICE_SEAT, behind: BEHIND_OFFICE_CHAIR, table: F.ownDesk, treatSpot: CAN_SPOT },
    quietDesk: {
      chair: F.quietChair,
      seat: QUIET_SEAT,
      behind: BEHIND_QUIET_CHAIR,
      table: F.quietDesk,
      treatSpot: QUIET_CAN_SPOT,
    },
  },
  treat: { id: 'soda', icon: 'can' },
  ambient: OFFICE_AMBIENT,
  lights: OFFICE_LIGHTS,
};

/** A round of table tennis: how often the ball flies across, and how long each time. */
const STROKES = 12;
const STROKE_MS = 520;

export class OfficeScene extends InteriorScene<OfficeInteractableId> {
  protected override readonly seats = { beanbag: BEANBAG_SEAT, sofa: OFFICE_SOFA_SEAT };

  private notes: Phaser.GameObjects.Rectangle[] = [];
  private ball!: Phaser.GameObjects.Rectangle;
  private partner!: Phaser.GameObjects.Sprite;
  /** The round of table tennis: walking to the table, or the time when it began. */
  private round: 'coming' | number | null = null;

  constructor(options: SceneOptions) {
    super('office', options, INTERIOR);
  }

  override update(time: number, delta: number): void {
    super.update(time, delta);
    const [today] = lastDays(this.options.focus.state.history, new Date(), 1);
    this.notes.forEach((note, i) => note.setVisible(i < today!.sessions));
    this.moveBall(time);
  }

  /** The round ends early when the player walks away. */
  private moveBall(time: number): void {
    if (this.round === null || (this.round === 'coming' && this.route)) return;
    if (this.round === 'coming') {
      this.round = time;
      this.options.diary.note('pingPong');
    }
    const stroke = (time - this.round) / STROKE_MS;
    if (stroke >= STROKES || this.route || this.leaving || distance(this.player, PING_PONG_SPOT) > 6) {
      this.round = null;
      this.ball.setVisible(false);
      this.partner.setFrame('side-idle');
      if (stroke >= STROKES) for (const { x, y } of [this.player, PING_PONG_PARTNER]) this.floatUp('heart', { x, y: y - 30, w: 0, h: 0 }, 1);
      return;
    }
    const across = stroke % 1;
    const toPartner = Math.floor(stroke) % 2 === 0;
    const along = toPartner ? across : 1 - across;
    // Over the net in a high arc, then a low one after the bounce.
    const height = across < 0.7 ? 11 * Math.sin((across / 0.7) * Math.PI * 0.75 + Math.PI * 0.25) : 5 * Math.sin(((across - 0.7) / 0.3) * Math.PI * 0.6);
    this.ball.setVisible(true).setPosition(Math.round(BALL_PATH.from + (BALL_PATH.to - BALL_PATH.from) * along), Math.round(BALL_PATH.y - height));
    const swings = across < 0.25;
    this.partner.setFrame(swings && !toPartner ? 'side-stepA' : 'side-idle');
    this.player.look('right', swings && toPartner);
  }

  protected sounds(): Soundscape {
    return officeSounds();
  }

  protected labelFor(id: OfficeInteractableId): string {
    switch (id) {
      case 'desk':
      case 'quietDesk':
        return this.workLabel;
      case 'board':
        return 'Xem việc hôm nay';
      case 'vending':
        return this.treatLabel('soda');
      case 'team':
        return this.talkLabel('trang');
      case 'beanbag':
      case 'sofa':
        return 'Ngồi nghỉ';
      case 'kitchen':
        return 'Pha trà (miễn phí)';
      case 'pingPong':
        return 'Đánh bóng bàn';
      case 'door':
        return 'Ra phố';
    }
  }

  protected use(id: OfficeInteractableId): void {
    switch (id) {
      case 'desk':
      case 'quietDesk':
        this.options.focus.toggle();
        return;
      case 'board':
        this.options.openTasks();
        return;
      case 'vending':
        this.buyTreat('soda', 'can', { x: this.player.x, y: this.player.y - 32, w: 0, h: 0 });
        return;
      case 'team':
        this.talkTo('trang', id);
        return;
      case 'beanbag':
      case 'sofa':
        this.takeSeat(id);
        return;
      case 'kitchen':
        this.floatUp('tea', { x: this.player.x, y: this.player.y - 32, w: 0, h: 0 }, 1);
        return;
      case 'pingPong':
        this.startRound();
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
    const [trang, phuc] = COLLEAGUES_IN_MEETING;
    this.addNeighbour('trang', 'colleague-2', trang!, 'resting-idle');
    this.addPerson('colleague-3', phuc!, 'resting-idle');
    COLLEAGUES_AT_BOARD.forEach((at, i) => this.addPerson(`colleague-${i + 4}`, at, 'resting-idle'));
    this.addPerson('colleague-6', PRESENTER, 'side-idle').setFlipX(true);
    this.partner = this.addPerson('colleague-7', PING_PONG_PARTNER, 'side-idle').setFlipX(true);
    const { pingPong } = F;
    this.ball = this.add.rectangle(0, 0, 2, 2, 0xffffff).setOrigin(0).setDepth(pingPong.y + pingPong.h + 0.1).setVisible(false);
    this.sendRobot();

    // The two at the table keep talking, one after the other.
    this.keepTalking(COLLEAGUES_IN_MEETING, 3400);
    this.keepTalking(KITCHEN_TALK.map((i) => OFFICE_CROWD[i]!.at), 4600);
  }

  private startRound(): void {
    if (this.round !== null) return;
    this.round = 'coming';
    this.walkAlong(this.walkMap.findPath(this.player, PING_PONG_SPOT));
  }

  /** Vacuums up and down in front of the meeting room, with a rest at each end. */
  private sendRobot(): void {
    const { from, to, y } = ROBOT_PATH;
    const robot = this.addImage('robot', { x: from, y: y - 7 }, y);
    this.tweens.add({ targets: robot, x: to - robot.width, duration: 11000, hold: 5000, yoyo: true, repeat: -1, repeatDelay: 7000 });
  }
}
