import Phaser from 'phaser';
import {
  paintBar,
  paintCafe,
  paintCafeRug,
  paintCafeWindow,
  paintCounter,
  paintSofa,
} from '../art/cafe';
import { DECORATION_PAINTERS } from '../art/decorations';
import {
  deskPainter,
  paintBeanbag,
  paintCooler,
  paintMeetingTable,
  paintOffice,
  paintOfficeWindow,
  paintPrinter,
  paintVending,
} from '../art/office';
import {
  furniturePainter,
  glassArea,
  paint,
  paintBackdrop,
  paintDoormat,
  paintPoster,
  paintRug,
  paintWindowFrame,
  type Painter,
} from '../art/room';
import { CLOUDS_SIZE, paintClouds } from '../art/sky';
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
import {
  BARISTA_COLORS,
  BOWL,
  BUBBLE,
  CAN,
  CAT,
  CAT_BOWL,
  CAT_WALK,
  COLLEAGUE_COLORS,
  CUP,
  FISH,
  HEART,
  KITTEN_COLORS,
  NOTE,
  PASSERBY_COLORS,
  PLAYER_FRAMES,
  PLAYER_SIZE,
  POSES,
  SNORE,
  SPARKLE,
  SPRITE_COLORS,
  STEAM,
  STRAY_COLORS,
  WHITE_COLORS,
  type PixelMap,
  type PlayerRow,
} from '../art/sprites';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { CAFE_FURNITURE, CAFE_RUG, CAFE_WINDOW } from '../world/cafe';
import { DECORATIONS } from '../world/decorations';
import { OFFICE_FURNITURE, OFFICE_WINDOW } from '../world/office';
import { DOORMAT, FURNITURE, FURNITURE_IDS, HOLIDAY_PLANT, HOLIDAY_WALL, POSTER, RUG, WINDOW } from '../world/room';
import { BUS_STOPS, LAMP_POSTS, PAVEMENT_Y, PROP_IDS, PROPS, STREET_WIDTH } from '../world/street';

/**
 * Prepares every texture and animation, then starts the room.
 * To use real image files, add a preload() with this.load.* and the same keys.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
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
    this.texture('doormat', DOORMAT.w, DOORMAT.h, (ctx, w, h) => paint(ctx, paintDoormat, w, h));
    for (const id of FURNITURE_IDS) {
      if (id === 'cat') continue;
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
    this.pixelMap('note', NOTE);
    this.pixelMap('snore', SNORE);
    this.createPerson('player');
    for (const facing of ['down', 'up', 'side', 'typing'] as const) this.walkAnimation('player', facing, facing);
    this.createStreet();
    this.createCafe();
    this.createOffice();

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
    umbrella('player', '#f2c46a', '#ffe2a0');
    PASSERBY_COLORS.forEach((colors, i) => {
      umbrella(String(i), ['#d87d86', '#6f8fb8', '#8fc4b8'][i % 3]!, ['#f4aeb0', '#a9c4de', '#c4e6da'][i % 3]!);
      this.createPerson(`passerby-${i}`, colors);
      this.walkAnimation(`passerby-${i}`, 'side', `passerby-${i}-side`);
    });

    this.pixelMap('strayCat', CAT, STRAY_COLORS);
    this.pixelMap('catBowl', CAT_BOWL);
    CAT_WALK.forEach((map, i) => this.pixelMap(`blackCat-walk-${i}`, map, { ...STRAY_COLORS, y: '#ffe27a' }));
    this.anims.create({
      key: 'blackCat-walk',
      frames: CAT_WALK.map((_, i) => ({ key: `blackCat-walk-${i}` })),
      frameRate: 7,
      repeat: -1,
    });
    this.pixelMap('cup', CUP);
    this.pixelMap('bowl', BOWL);
    this.pixelMap('steam', STEAM);
  }

  private createCafe(): void {
    const { counter, bar, sofa } = CAFE_FURNITURE;
    const glass = glassArea(CAFE_WINDOW);
    this.painted('cafe', GAME_WIDTH, GAME_HEIGHT, paintCafe);
    this.blank('cafe-view', glass.w, glass.h);
    this.painted('cafe-window', CAFE_WINDOW.w, CAFE_WINDOW.h, paintCafeWindow);
    this.painted('cafe-rug', CAFE_RUG.w, CAFE_RUG.h, paintCafeRug);
    this.painted('cafe-counter', counter.w, counter.h, paintCounter);
    this.painted('cafe-bar', bar.w, bar.h, paintBar);
    this.painted('cafe-sofa', sofa.w, sofa.h, paintSofa);
    this.pixelMap('whiteCat', CAT, WHITE_COLORS);
    this.createPerson('barista', BARISTA_COLORS);
    this.walkAnimation('passerby-1', 'typing', 'passerby-1-typing');
  }

  private createOffice(): void {
    const { ownDesk, leftDesk, printer, vending, cooler, meetingTable, beanbag } = OFFICE_FURNITURE;
    const glass = glassArea(OFFICE_WINDOW);
    this.painted('office', GAME_WIDTH, GAME_HEIGHT, paintOffice);
    this.blank('office-view', glass.w, glass.h);
    this.painted('office-window', OFFICE_WINDOW.w, OFFICE_WINDOW.h, paintOfficeWindow);
    this.painted('office-desk', leftDesk.w, leftDesk.h, deskPainter(false));
    this.painted('office-own-desk', ownDesk.w, ownDesk.h, deskPainter(true));
    this.painted('printer', printer.w, printer.h, paintPrinter);
    this.painted('vending', vending.w, vending.h, paintVending);
    this.painted('cooler', cooler.w, cooler.h, paintCooler);
    this.painted('meeting-table', meetingTable.w, meetingTable.h, paintMeetingTable);
    this.painted('beanbag', beanbag.w, beanbag.h, paintBeanbag);
    this.pixelMap('can', CAN);
    this.pixelMap('bubble', BUBBLE);
    COLLEAGUE_COLORS.forEach((colors, i) => {
      this.createPerson(`colleague-${i}`, colors);
      this.walkAnimation(`colleague-${i}`, 'typing', `colleague-${i}-typing`);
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
  private createPerson(key: string, recolor: Record<string, string> = {}): void {
    const { w, h } = PLAYER_SIZE;
    const colors = { ...SPRITE_COLORS, ...recolor };
    const rows = Object.keys(PLAYER_FRAMES) as PlayerRow[];
    const sheet = this.texture(key, w * POSES.length, h * rows.length, (ctx) => {
      rows.forEach((name, row) => {
        PLAYER_FRAMES[name].forEach((map, col) => drawMap(ctx, map, col * w, row * h, colors));
      });
    });
    rows.forEach((name, row) => {
      POSES.forEach((pose, col) => sheet.add(`${name}-${pose}`, 0, col * w, row * h, w, h));
    });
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

function drawMap(
  ctx: CanvasRenderingContext2D,
  map: PixelMap,
  left: number,
  top: number,
  colors: Record<string, string> = SPRITE_COLORS,
): void {
  map.forEach((row, y) => {
    [...row].forEach((char, x) => {
      const color = colors[char];
      if (!color) return;
      ctx.fillStyle = color;
      ctx.fillRect(left + x, top + y, 1, 1);
    });
  });
}
