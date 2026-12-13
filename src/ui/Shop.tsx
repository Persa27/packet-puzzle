import { t } from '../i18n';
import { PRICES } from '../world/balance';
import type { Progress } from '../world/schema';
import { WEAPONS, type WeaponId } from '../world/weapons';

interface Props {
  progress: Progress;
  onBuy: (weapon: WeaponId) => void;
}

/** Weapons in the order they can be bought. */
export function Shop({ progress, onBuy }: Props) {
  return (
    <section className="shop" id="shop" aria-label={t('ui.shop')}>
      <h2>{t('ui.shop')}</h2>
      <ul>
        {WEAPONS.map((w, i) => {
          const owned = progress.weapons.includes(w);
          const previous = WEAPONS[i - 1];
          const inOrder = !previous || progress.weapons.includes(previous);
          const affordable = progress.points >= PRICES[w];
          return (
            <li key={w} className={`shop-item${owned ? ' is-owned' : ''}`}>
              <span className="shop-name">{t(`weapon.${w}`)}</span>
              <span className="shop-price">{t('ui.points', { n: PRICES[w] })}</span>
              <button type="button" disabled={owned || !inOrder || !affordable} onClick={() => onBuy(w)}>
                {owned ? t('ui.owned') : t('ui.buy')}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
