import Phaser from 'phaser';
import { BOOKS_AMBIENT } from '../art/bookshop';
import { cafeViewPainter } from '../art/cafe';
import { bookshopSounds, type Soundscape } from '../audio/soundscape';
import {
  ARMCHAIR_SEAT,
  BEHIND_BOOKS_CHAIR,
  BOOKS_DOORMAT,
  BOOKS_ENTRANCE,
  BOOKS_FLOOR,
  BOOKS_FURNITURE,
  BOOKS_INTERACTABLES,
  BOOKS_LIGHTS,
  BOOKS_RUG,
  BOOKS_SEAT,
  BOOKS_SOLIDS,
  BOOKS_WINDOWS,
  BOOKSELLER,
  READER,
  SAYINGS,
  type BooksInteractableId,
} from '../world/bookshop';
import { InteriorScene, type Interior } from './InteriorScene';
import type { SceneOptions } from './WalkScene';

const { farShelf, leftShelf, rightShelf, desk, ownChair, counter, armchair, floorLamp, newBooks, dog } = BOOKS_FURNITURE;

const INTERIOR: Interior<BooksInteractableId> = {
  floor: BOOKS_FLOOR,
  entrance: BOOKS_ENTRANCE,
  doormat: BOOKS_DOORMAT,
  rugs: [BOOKS_RUG],
  windows: BOOKS_WINDOWS,
  sunTop: 108,
  view: cafeViewPainter,
  furniture: [
    ['books-shelf-0', farShelf],
    ['books-shelf-1', leftShelf],
    ['books-ladder', rightShelf],
    ['books-desk', desk],
    ['books-chair', ownChair],
    ['books-counter', counter],
    ['books-armchair', armchair],
    ['books-lamp', floorLamp],
    ['books-new', newBooks],
    ['dog', dog],
  ],
  solids: BOOKS_SOLIDS,
  interactables: BOOKS_INTERACTABLES,
  work: { desk: { chair: ownChair, seat: BOOKS_SEAT, behind: BEHIND_BOOKS_CHAIR, table: desk } },
  ambient: BOOKS_AMBIENT,
  lights: BOOKS_LIGHTS,
};

export class BookshopScene extends InteriorScene<BooksInteractableId> {
  protected override readonly seats = { armchair: ARMCHAIR_SEAT };
  /** Order in which the books are taken from the shelf, and the open one until the player walks away. */
  private readonly pile = Phaser.Utils.Array.Shuffle([...SAYINGS]);
  private open: string | null = null;

  constructor(options: SceneOptions) {
    super('books', options, INTERIOR);
  }

  override update(time: number, delta: number): void {
    super.update(time, delta);
    if (this.nearby?.id !== 'shelf') this.open = null;
  }

  protected sounds(): Soundscape {
    return bookshopSounds();
  }

  protected labelFor(id: BooksInteractableId): string {
    switch (id) {
      case 'sau':
        return this.talkLabel('sau');
      case 'desk':
        return this.workLabel;
      case 'shelf':
        return this.open ? `“${this.open}”` : 'Đọc một câu';
      case 'armchair':
        return 'Ngồi nghỉ';
      case 'dog':
        return 'Xoa đầu cún';
      case 'door':
        return 'Ra phố';
    }
  }

  protected use(id: BooksInteractableId): void {
    switch (id) {
      case 'sau':
        this.talkTo('sau', id);
        return;
      case 'desk':
        this.options.focus.toggle();
        return;
      case 'shelf':
        this.open = this.pile.shift()!;
        this.pile.push(this.open);
        return;
      case 'armchair':
        this.takeSeat(id);
        return;
      case 'dog':
        this.floatUp('heart', dog, 4);
        return;
      case 'door':
        this.leaveTo('street');
        return;
    }
  }

  protected furnish(): void {
    this.addPerson('passerby-0', READER, 'up-idle');
    this.addNeighbour('sau', 'bookseller', BOOKSELLER);
    this.time.addEvent({ delay: 3300, loop: true, callback: () => this.floatUp('snore', { ...dog, w: 10 }, 2) });
  }
}
