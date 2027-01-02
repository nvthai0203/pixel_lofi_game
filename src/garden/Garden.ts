import type { Look } from '../scenery/look';
import type { Wallet } from '../shop/Wallet';
import { pickPlant, plantOf, type PlantId, type PlantKind } from './plants';

/** Finished sessions from the seed to the harvest. */
export const SESSIONS_TO_BLOOM = 5;

/** What is remembered between visits. */
export interface GardenSave {
  /** What is in the pot, and how many sessions were finished when it was sown. Null while it is empty. */
  sown: { readonly kind: PlantId; readonly at: number } | null;
  /** How many of each kind were harvested. */
  grown: Readonly<Partial<Record<PlantId, number>>>;
}
export const EMPTY_GARDEN: GardenSave = { sown: null, grown: {} };

/** The flower pot on the window sill. Every finished session makes the plant grow. */
export class Garden {
  private completed = 0;
  private current = EMPTY_GARDEN;
  private readonly wallet: Pick<Wallet, 'earn'>;
  private readonly random: () => number;
  private readonly listeners = new Set<(garden: Garden) => void>();

  constructor(wallet: Pick<Wallet, 'earn'>, random = Math.random) {
    this.wallet = wallet;
    this.random = random;
  }

  get save(): GardenSave {
    return this.current;
  }

  /** From 0, just sown, to SESSIONS_TO_BLOOM. Null while the pot is empty. */
  get stage(): number | null {
    const { sown } = this.current;
    return sown && Math.max(0, Math.min(SESSIONS_TO_BLOOM, this.completed - sown.at));
  }

  get isRipe(): boolean {
    return this.stage === SESSIONS_TO_BLOOM;
  }

  count(id: PlantId): number {
    return this.current.grown[id] ?? 0;
  }

  /** Calls the listener now and after every change. Returns a function that unsubscribes. */
  subscribe(listener: (garden: Garden) => void): () => void {
    this.listeners.add(listener);
    listener(this);
    return () => this.listeners.delete(listener);
  }

  /** Called on every timer tick. */
  setCompleted(completed: number): void {
    if (completed === this.completed) return;
    this.completed = completed;
    const { sown } = this.current;
    // The sessions were cleared: the plant starts again with them.
    if (sown && sown.at > completed) this.restore({ ...this.current, sown: { ...sown, at: completed } });
    else this.tell();
  }

  /** Does nothing while something grows in the pot. */
  sow(look: Look): void {
    if (!this.current.sown) this.restore({ ...this.current, sown: this.seed(look) });
  }

  /** Takes the ripe plant and sows the next seed. Returns null when it is not ripe. */
  harvest(look: Look): { plant: PlantKind; isNew: boolean } | null {
    const { sown, grown } = this.current;
    if (!sown || !this.isRipe) return null;
    const plant = plantOf(sown.kind);
    const before = this.count(plant.id);
    this.current = { ...this.current, grown: { ...grown, [plant.id]: before + 1 } };
    this.restore({ ...this.current, sown: this.seed(look) });
    this.wallet.earn(plant.coins);
    return { plant, isNew: before === 0 };
  }

  restore(save: GardenSave): void {
    this.current = save;
    this.tell();
  }

  private seed(look: Look): GardenSave['sown'] {
    return { kind: pickPlant(look, (id) => this.count(id) > 0, this.random).id, at: this.completed };
  }

  private tell(): void {
    for (const listener of this.listeners) listener(this);
  }
}
