import type { FocusTimer } from '../focus/FocusTimer';
import { lastDays } from '../focus/history';
import type { Cats } from '../pets/Cats';
import type { Scenery } from '../scenery/Scenery';
import type { Wallet } from '../shop/Wallet';
import type { Moment } from './people';

/** What someone who talks to the player can see or know right now. */
export function currentMoment(
  { focus, scenery, wallet, cats }: { focus: FocusTimer; scenery: Scenery; wallet: Wallet; cats: Cats },
  now = new Date(),
): Moment {
  const [today] = lastDays(focus.state.history, now, 1);
  return { now, look: scenery.look, sessions: today!.sessions, treat: wallet.treat, adopted: cats.adopted };
}
