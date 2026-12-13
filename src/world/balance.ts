import type { WeaponId } from './weapons';

/** Ongoing income per second is a route's points divided by this. */
export const INCOME_DIVISOR = 10;

/** Weapon prices in packets. Set so the intended path can always afford them from opening bonuses alone. */
export const PRICES: Record<WeaponId, number> = { gateway: 2, dns: 10 };
