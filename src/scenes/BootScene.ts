import Phaser from 'phaser';
import {
  LAMPLIGHT,
  paintLamplight,
  paintLuggage,
  paintTrain,
  paintTrainBench,
  paintTrainChair,
  paintTrainRug,
  paintTrainSeats,
  paintTrainTable,
  paintTrolley,
  trainWindowPainter,
} from '../art/train';
import { TRAIN_FURNITURE, TRAIN_RUG, TRAIN_WINDOWS } from '../world/train';
import {
  paintArmchair,
  paintBookCounter,
  paintBookshop,
  paintBooksRug,
  paintFloorLamp,
  paintNewBooks,
  paintReadingDesk,
  paintWoodenChair,
  shelfPainter,
} from '../art/bookshop';
import {
  barPainter,
  paintBlueSofa,
  paintCafe,
  paintCafeRug,
  paintCafeTree,
  paintCounter,
  paintFriendsTable,
  paintGameShelf,
  paintPiano,
  paintPianoStool,
  paintSofa,
  windowPainter,
} from '../art/cafe';
import {
  GUITAR_SIZE,
  MARKET_SIZE,
  paintGrill,
  paintHat,
  paintHeldGuitar,
  paintLanternStall,
  paintMarketGlow,
  paintMarketTable,
  paintRing,
  paintStage,
  paintSweetsStall,
  paintTossBooth,
  RING_SIZE,
  STAGE_SIZE,
} from '../art/market';
import { DECORATION_PAINTERS } from '../art/decorations';
import { GIFT_PICTURES } from '../art/gifts';
import { CASSETTE, cassetteColors } from '../art/cassette';
import { TAPES } from '../tapes/tapeKinds';
import { BITE, BOBBER, FISH_PICTURES, paintFishingRod } from '../art/fish';
import {
  deskPainter,
  officeWindowPainter,
  paintBeanbag,
  paintBoardTable,
  paintCooler,
  paintGlassRoom,
  paintKitchenette,
  paintMeetingTable,
  paintOffice,
  paintPingPongTable,
  paintPrinter,
  paintRobot,
  paintVending,
} from '../art/office';
import {
  fanPainter,
  paintFridge,
  paintKitchen,
  paintPhoShop,
  paintPhoTable,
  paintSmallTable,
  paintStool,
} from '../art/phoShop';
import {
  furniturePainter,
  glassArea,
  paint,
  paintBackdrop,
  paintDoormat,
  paintRadio,
  paintPoster,
  paintRug,
  paintWindowFrame,
  type Painter,
} from '../art/room';
import { METEOR_SIZE, paintHatch, paintLounger, paintMeteor, paintRoofTable, paintScopeFrame, paintSideTable, paintTank } from '../art/roof';
import { CLOUDS_SIZE, paintClouds } from '../art/sky';
import { PLANT_SIZE, plantPainter } from '../art/plants';
import {
  BUS_SIZE,
  HEADLIGHT_SIZE,
  MOTORBIKE_SIZE,
  paintBus,
  paintBusLights,
  paintBusSign,
  paintHeadlight,
  paintMotorbike,
  PROP_PAINTERS,
  SKYLINE_WIDTH,
  UMBRELLA_SIZE,
  umbrellaPainter,
} from '../art/street';
import { drawMap, drawPerson, drawPlayer, PERSON_ROWS, PERSON_SHEET } from '../art/person';
import {
  ATTENDANT_COLORS,
  BARISTA_COLORS,
  BOOKSELLER_COLORS,
  BOWL,
  BUBBLE,
  CAN,
  CANDLE,
  CAT,
  CAT_BOWL,
  CAT_SIT,
  CAT_WALK,
  COLLEAGUE_COLORS,
  COOK_COLORS,
  CUP,
  DOG,
  DOG_COLORS,
  FISH,
  FRIEND_COLORS,
  ENVELOPE,
  FLAME,
  HEART,
  KITTEN_COLORS,
  MUSICIAN_COLORS,
  NOTE,
  PLAYER_SIZE,
  POSES,
  RICE_PAPER,
  SNORE,
  SPARKLE,
  SPRITE_COLORS,
  STEAM,
  STRAY_COLORS,
  SUITCASE,
  TOWNSFOLK,
  SWEETS,
  TEA,
  WAITER_COLORS,
  WHITE_COLORS,
  type PersonStyle,
  type PixelMap,
  type PlayerRow,
} from '../art/sprites';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { SKY_MAP } from '../stars/constellations';
import type { Outfit } from '../outfit/Outfit';
import { BOOKS_FURNITURE, BOOKS_RUG, BOOKS_WINDOWS } from '../world/bookshop';
import { CAFE_FURNITURE, CAFE_RUGS, CAFE_WIDTH, CAFE_WINDOWS } from '../world/cafe';
import { DECORATIONS } from '../world/decorations';
import type { Rect } from '../world/geometry';
import { BOARD_TABLE, OFFICE_FURNITURE, OFFICE_WIDTH, OFFICE_WINDOWS } from '../world/office';
import { PHO_FURNITURE, PHO_WINDOWS } from '../world/phoShop';
import { MARKET_FURNITURE } from '../world/market';
import { HATCH, LAUNDRY, PARAPET, PARASOL, ROOF_FURNITURE, ROOF_SKYLINE_Y } from '../world/roof';
import {
  DOORMAT, RADIO,
  FURNITURE,
  FURNITURE_IDS,
  HOLIDAY_PLANT,
  HOLIDAY_WALL,
  POSTER,
  RUG,
  WINDOW,
  type PanedWindow,
} from '../world/room';
import { BUS_STOPS, FISHING_ROD, LAMP_POSTS, PAVEMENT_Y, PROP_IDS, PROPS, STREET_WIDTH } from '../world/street';
import { repaint } from './repaint';

/**
 * Prepares every texture and animation, then starts the room.
 * To use real image files, add a preload() with this.load.* and the same keys.
 */
const UMBRELLAS = [
  ['#d87d86', '#f4aeb0'],
  ['#6f8fb8', '#a9c4de'],
  ['#8fc4b8', '#c4e6da'],
  ['#e5b04f', '#ffdf96'],
  ['#8f7cc4', '#c3b4ea'],
] as const;

export class BootScene extends Phaser.Scene {
  private readonly outfit: Outfit;

  constructor(outfit: Outfit) {
    super('boot');
    this.outfit = outfit;
  }

  create(): void {
    this.texture('backdrop', GAME_WIDTH, GAME_HEIGHT, (ctx, w, h) => paint(ctx, paintBackdrop, w, h));
    const glass = glassArea(WINDOW);
    this.blank('sky', glass.w, glass.h);
    this.blank('holiday-plant', HOLIDAY_PLANT.w, HOLIDAY_PLANT.h);
    this.blank('holiday-wall', HOLIDAY_WALL.w, HOLIDAY_WALL.h);
    this.texture('window', WINDOW.w, WINDOW.h, (ctx, w, h) => paint(ctx, paintWindowFrame, w, h));
    this.texture('poster', POSTER.w, POSTER.h, (ctx, w, h) => paint(ctx, paintPoster, w, h));
    this.texture('rug', RUG.w, RUG.h, (ctx, w, h) => paint(ctx, paintRug, w, h));
    this.texture('radio', RADIO.w, RADIO.h, (ctx, w, h) => paint(ctx, paintRadio, w, h));
    this.texture('doormat', DOORMAT.w, DOORMAT.h, (ctx, w, h) => paint(ctx, paintDoormat, w, h));
    for (const id of FURNITURE_IDS) {
      const { w, h } = FURNITURE[id];
      this.texture(id, w, h, (ctx) => paint(ctx, furniturePainter(id), w, h));
    }
    for (const { id, w, h } of DECORATIONS) {
      if (id === 'kitten') continue;
      this.texture(id, w, h, (ctx) => paint(ctx, DECORATION_PAINTERS[id], w, h));
    }

    this.pixelMap('cat', CAT);
    this.pixelMap('kitten', CAT, KITTEN_COLORS);
    this.pixelMap('fish', FISH);
    this.pixelMap('sparkle', SPARKLE);
    this.pixelMap('heart', HEART);
    this.pixelMap('envelope', ENVELOPE, { x: '#2b1d33', w: '#fff8ea', l: '#cdbfae', r: '#d9483f' });
    this.pixelMap('note', NOTE);
    this.pixelMap('candle', CANDLE);
    this.pixelMap('flame', FLAME);
    this.pixelMap('snore', SNORE);
    this.createPerson('player');
    for (const facing of ['down', 'up', 'side', 'typing'] as const) this.walkAnimation('player', facing, facing);
    this.createStreet();
    this.createCafe();
    this.createBookshop();
    this.createPhoShop();
    this.createOffice();
    this.createTrain();
    this.createRoof();
    this.createMarket();

    this.outfit.subscribe((worn) => {
      const player = this.textures.get('player') as Phaser.Textures.CanvasTexture;
      drawPlayer(player.context, worn);
      player.refresh();
      repaint(this, 'umbrella-player', umbrellaPainter(worn.umbrella.color, worn.umbrella.second));
    });

    this.scene.start('room');
  }

  private texture(
    key: string,
    w: number,
    h: number,
    draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  ): Phaser.Textures.CanvasTexture {
    const texture = this.textures.createCanvas(key, w, h);
    if (!texture) throw new Error(`Texture "${key}" already exists`);
    draw(texture.context, w, h);
    texture.refresh();
    return texture;
  }

  private pixelMap(key: string, map: PixelMap, recolor: Record<string, string> = {}): void {
    const colors = { ...SPRITE_COLORS, ...recolor };
    this.texture(key, map[0]!.length, map.length, (ctx) => drawMap(ctx, map, 0, 0, colors));
  }

  /** A cat that is awake. */
  private createCat(key: string, recolor: Record<string, string> = {}): void {
    this.pixelMap(`${key}-sit`, CAT_SIT, recolor);
    CAT_WALK.forEach((map, i) => this.pixelMap(`${key}-walk-${i}`, map, recolor));
    this.anims.create({
      key: `${key}-walk`,
      frames: CAT_WALK.map((_, i) => ({ key: `${key}-walk-${i}` })),
      frameRate: 7,
      repeat: -1,
    });
  }

  private createStreet(): void {
    const add = this.painted.bind(this);
    this.blank('street-sky', GAME_WIDTH, PAVEMENT_Y);
    add('clouds', CLOUDS_SIZE.w, CLOUDS_SIZE.h, paintClouds);
    this.blank('skyline', SKYLINE_WIDTH, PAVEMENT_Y);
    this.blank('street', STREET_WIDTH, GAME_HEIGHT);
    this.blank('street-glow', STREET_WIDTH, PAVEMENT_Y);
    for (const id of PROP_IDS) {
      if (id !== 'strayCat') add(id, PROPS[id].w, PROPS[id].h, PROP_PAINTERS[id]);
    }
    this.blank('lamp-post', LAMP_POSTS[0]!.w, LAMP_POSTS[0]!.h);
    const { sign } = BUS_STOPS.homeStop;
    add('bus-sign', sign.w, sign.h, paintBusSign);
    add('bus', BUS_SIZE.w, BUS_SIZE.h, paintBus);
    add('bus-lights', BUS_SIZE.w, BUS_SIZE.h, paintBusLights);
    add('motorbike', MOTORBIKE_SIZE.w, MOTORBIKE_SIZE.h, paintMotorbike);
    add('headlight', HEADLIGHT_SIZE.w, HEADLIGHT_SIZE.h, paintHeadlight);

    const umbrella = (name: string, color: string, light: string) =>
      add(`umbrella-${name}`, UMBRELLA_SIZE.w, UMBRELLA_SIZE.h, umbrellaPainter(color, light));
    this.blank('umbrella-player', UMBRELLA_SIZE.w, UMBRELLA_SIZE.h);
    TOWNSFOLK.forEach(({ colors, style }, i) => {
      const [color, light] = UMBRELLAS[i % UMBRELLAS.length]!;
      umbrella(String(i), color, light);
      this.createPerson(`passerby-${i}`, colors, style);
      this.personAnimations(`passerby-${i}`);
    });
    this.pixelMap('suitcase', SUITCASE);

    add('fishing-rod', FISHING_ROD.w, FISHING_ROD.h, paintFishingRod);
    add('sillPlant', PLANT_SIZE.w, PLANT_SIZE.h, plantPainter(null));
    this.pixelMap('bobber', BOBBER, { r: '#ee5f52', w: '#ffffff' });
    this.pixelMap('bite', BITE, { y: '#ffe27a' });
    for (const [id, { map, colors }] of Object.entries(FISH_PICTURES)) this.pixelMap(`fish-${id}`, map, colors);
    for (const [id, { map, colors }] of Object.entries(GIFT_PICTURES)) this.pixelMap(`gift-${id}`, map, colors);

    this.pixelMap('strayCat', CAT, STRAY_COLORS);
    for (const tape of TAPES) this.pixelMap(`tape-${tape.id}`, CASSETTE, cassetteColors(tape));
    this.pixelMap('catBowl', CAT_BOWL);
    this.createCat('cat');
    this.createCat('blackCat', { ...STRAY_COLORS, y: '#ffe27a' });
    this.pixelMap('cup', CUP);
    this.pixelMap('bowl', BOWL);
    this.pixelMap('steam', STEAM);
  }

  private createCafe(): void {
    const { counter, bar, sofa, shelf, backBar, piano, stool, friendsTable, tree } = CAFE_FURNITURE;
    this.interior('cafe', paintCafe, CAFE_WINDOWS, windowPainter, CAFE_WIDTH);
    CAFE_RUGS.forEach(({ w, h }, i) => this.painted(`cafe-rug-${i}`, w, h, paintCafeRug));
    this.painted('cafe-counter', counter.w, counter.h, paintCounter);
    this.painted('cafe-bar', bar.w, bar.h, barPainter('laptop'));
    this.painted('cafe-back-bar', backBar.w, backBar.h, barPainter('sketchbook'));
    this.painted('cafe-sofa', sofa.w, sofa.h, paintSofa);
    this.painted('game-shelf', shelf.w, shelf.h, paintGameShelf);
    this.painted('piano', piano.w, piano.h, paintPiano);
    this.painted('piano-stool', stool.w, stool.h, paintPianoStool);
    this.painted('friends-table', friendsTable.w, friendsTable.h, paintFriendsTable);
    this.painted('cafe-tree', tree.w, tree.h, paintCafeTree);
    FRIEND_COLORS.forEach((colors, i) => this.createPerson(`friend-${i}`, colors));
    this.pixelMap('whiteCat', CAT, WHITE_COLORS);
    this.createPerson('barista', BARISTA_COLORS);
    this.createPerson('waiter', WAITER_COLORS);
    this.personAnimations('waiter');
  }

  private createBookshop(): void {
    const { farShelf, desk, ownChair, counter, armchair, floorLamp, newBooks } = BOOKS_FURNITURE;
    this.interior('books', paintBookshop, BOOKS_WINDOWS, windowPainter);
    const add = (name: string, { w, h }: Rect, painter: Painter) => this.painted(`books-${name}`, w, h, painter);
    add('rug-0', BOOKS_RUG, paintBooksRug);
    add('shelf-0', farShelf, shelfPainter(2));
    add('shelf-1', farShelf, shelfPainter(7));
    add('ladder', farShelf, shelfPainter(5, true));
    add('desk', desk, paintReadingDesk);
    add('chair', ownChair, paintWoodenChair);
    add('counter', counter, paintBookCounter);
    add('armchair', armchair, paintArmchair);
    add('lamp', floorLamp, paintFloorLamp);
    add('new', newBooks, paintNewBooks);
    this.pixelMap('dog', DOG, DOG_COLORS);
    this.createPerson('bookseller', BOOKSELLER_COLORS);
  }

  private createPhoShop(): void {
    const { table, ownChair, fridge, kitchen, leftTable } = PHO_FURNITURE;
    this.interior('pho', paintPhoShop, PHO_WINDOWS, windowPainter);
    this.painted('pho-table', table.w, table.h, paintPhoTable);
    this.painted('stool', ownChair.w, ownChair.h, paintStool);
    this.painted('pho-fridge', fridge.w, fridge.h, paintFridge);
    this.painted('pho-kitchen', kitchen.w, kitchen.h, paintKitchen);
    this.painted('pho-small-table', leftTable.w, leftTable.h, paintSmallTable);
    for (const i of [0, 1]) this.painted(`fan-${i}`, 52, 7, fanPainter(i === 1));
    this.pixelMap('tea', TEA);
    this.createPerson('cook', COOK_COLORS);
  }

  private createTrain(): void {
    const { table, ownChair, bench, luggage, seats, trolley } = TRAIN_FURNITURE;
    this.interior('train', paintTrain, TRAIN_WINDOWS, trainWindowPainter);
    const add = (name: string, { w, h }: { w: number; h: number }, painter: Painter) =>
      this.painted(`train-${name}`, w, h, painter);
    add('rug-0', TRAIN_RUG, paintTrainRug);
    add('table', table, paintTrainTable);
    add('chair', ownChair, paintTrainChair);
    add('bench', bench, paintTrainBench);
    add('luggage', luggage, paintLuggage);
    add('seats', seats, paintTrainSeats);
    add('trolley', trolley, paintTrolley);
    add('lamplight', LAMPLIGHT, paintLamplight);
    this.createPerson('attendant', ATTENDANT_COLORS);
    // Eyes closed
    this.createPerson('sleeper', { ...TOWNSFOLK[2]!.colors, e: '#d79a78' });
  }

  private createRoof(): void {
    const { table, planters, lounger, sideTable, tank } = ROOF_FURNITURE;
    this.blank('roof-sky', GAME_WIDTH, PARAPET.y);
    this.blank('roof-skyline', GAME_WIDTH, PARAPET.y - ROOF_SKYLINE_Y);
    for (const layer of ['roof', 'roof-glow', 'roof-stars']) this.blank(layer, GAME_WIDTH, GAME_HEIGHT);
    this.blank('roof-planters', planters.w, planters.h);
    this.blank('roof-parasol', PARASOL.w, PARASOL.h);
    for (const gust of [0, 1]) this.blank(`roof-laundry-${gust}`, LAUNDRY.w, LAUNDRY.h);
    this.painted('roof-hatch', HATCH.w, HATCH.h, paintHatch);
    this.painted('roof-table', table.w, table.h, paintRoofTable);
    this.painted('roof-lounger', lounger.w, lounger.h, paintLounger);
    this.painted('roof-side-table', sideTable.w, sideTable.h, paintSideTable);
    this.painted('roof-tank', tank.w, tank.h, paintTank);
    this.painted('meteor', METEOR_SIZE.w, METEOR_SIZE.h, paintMeteor);
    this.blank('scope-sky', SKY_MAP.w, SKY_MAP.h);
    this.blank('scope-lines', SKY_MAP.w, SKY_MAP.h);
    this.painted('scope-frame', GAME_WIDTH, GAME_HEIGHT, paintScopeFrame);
  }

  private createMarket(): void {
    const { sweets, toss, grill, lanterns, table } = MARKET_FURNITURE;
    this.blank('market', MARKET_SIZE.w, MARKET_SIZE.h);
    this.blank('market-parasol', PARASOL.w, PARASOL.h);
    this.painted('market-glow', MARKET_SIZE.w, 40, paintMarketGlow);
    this.painted('market-sweets', sweets.w, sweets.h, paintSweetsStall);
    this.painted('market-toss', toss.w, toss.h, paintTossBooth);
    this.painted('market-grill', grill.w, grill.h, paintGrill);
    this.painted('market-lanterns', lanterns.w, lanterns.h, paintLanternStall);
    this.painted('market-table', table.w, table.h, paintMarketTable);
    this.painted('market-stage', STAGE_SIZE.w, STAGE_SIZE.h, paintStage);
    this.painted('held-guitar', GUITAR_SIZE.w, GUITAR_SIZE.h, paintHeldGuitar);
    this.painted('coin-hat', 11, 6, paintHat);
    this.painted('ring', RING_SIZE.w, RING_SIZE.h, paintRing);
    this.pixelMap('che', SWEETS);
    this.pixelMap('rice-paper', RICE_PAPER);
    this.createPerson('musician', MUSICIAN_COLORS);
  }

  /** What every InteriorScene needs. */
  private interior(
    place: string,
    walls: Painter,
    windows: readonly PanedWindow[],
    frame: (panes: number) => Painter,
    width = GAME_WIDTH,
  ): void {
    this.painted(place, width, GAME_HEIGHT, walls);
    windows.forEach((window, i) => {
      const glass = glassArea(window);
      this.blank(`${place}-view-${i}`, glass.w, glass.h);
      this.painted(`${place}-window-${i}`, window.w, window.h, frame(window.panes));
    });
  }

  private createOffice(): void {
    const { ownDesk, leftDesk, printer, vending, cooler, meetingTable, beanbag, glassRoom, kitchen, sofa, pingPong } =
      OFFICE_FURNITURE;
    this.interior('office', paintOffice, OFFICE_WINDOWS, officeWindowPainter, OFFICE_WIDTH);
    this.painted('office-desk', leftDesk.w, leftDesk.h, deskPainter(false));
    this.painted('office-own-desk', ownDesk.w, ownDesk.h, deskPainter(true));
    this.painted('printer', printer.w, printer.h, paintPrinter);
    this.painted('vending', vending.w, vending.h, paintVending);
    this.painted('cooler', cooler.w, cooler.h, paintCooler);
    this.painted('meeting-table', meetingTable.w, meetingTable.h, paintMeetingTable);
    this.painted('beanbag', beanbag.w, beanbag.h, paintBeanbag);
    this.painted('glass-room', glassRoom.w, glassRoom.h, paintGlassRoom);
    this.painted('board-table', BOARD_TABLE.w, BOARD_TABLE.h, paintBoardTable);
    this.painted('office-kitchen', kitchen.w, kitchen.h, paintKitchenette);
    this.painted('office-sofa', sofa.w, sofa.h, paintBlueSofa);
    this.painted('ping-pong', pingPong.w, pingPong.h, paintPingPongTable);
    this.painted('robot', 13, 7, paintRobot);
    this.pixelMap('can', CAN);
    this.pixelMap('bubble', BUBBLE);
    COLLEAGUE_COLORS.forEach((colors, i) => {
      this.createPerson(`colleague-${i}`, colors);
      this.personAnimations(`colleague-${i}`);
    });
  }

  /** Painted by its scene, because it changes with the time of day and the weather. */
  private blank(key: string, w: number, h: number): void {
    this.texture(key, w, h, () => {});
  }

  private painted(key: string, w: number, h: number, painter: Painter): void {
    this.texture(key, w, h, (ctx) => paint(ctx, painter, w, h));
  }

  /** One sheet: a row per PlayerRow, a column per pose. Frames are named e.g. "down-idle". */
  private createPerson(key: string, recolor: Record<string, string> = {}, style?: PersonStyle): void {
    const { w, h } = PLAYER_SIZE;
    const sheet = this.texture(key, PERSON_SHEET.w, PERSON_SHEET.h, (ctx) => drawPerson(ctx, recolor, { style }));
    PERSON_ROWS.forEach((name, row) => {
      POSES.forEach((pose, col) => sheet.add(`${name}-${pose}`, 0, col * w, row * h, w, h));
    });
  }

  private personAnimations(texture: string): void {
    for (const row of ['down', 'up', 'side', 'typing'] as const) this.walkAnimation(texture, row, `${texture}-${row}`);
  }

  private walkAnimation(texture: string, row: PlayerRow, key: string): void {
    this.anims.create({
      key,
      frames: ['stepA', 'idle', 'stepB', 'idle'].map((pose) => ({ key: texture, frame: `${row}-${pose}` })),
      frameRate: row === 'typing' ? 5 : 8,
      repeat: -1,
    });
  }
}
