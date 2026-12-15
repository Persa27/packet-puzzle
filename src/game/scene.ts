import type { Input } from '../levels/schema';
import type { Network, SlotField } from '../sim/types';

/** What the board and the settings helpers need: a network, where to draw it, and the fields the player types. */
export interface Scene {
  network: Network;
  layout: Record<string, { x: number; y: number }>;
  inputs: Input[];
  /** when set, the only fields shown empty for the player to notice; others appear only once they hold a value */
  fields?: SlotField[];
}
