import { useState } from 'react';
import { SHOP_ONLINE } from '../../lib/shop';
import { packageLabel } from '../../lib/catalog';
import { mediaUrl } from '../../lib/media';
import { weightLabel, type BundleTier } from '../../lib/bundles';
import { ui } from '../../i18n/copy';
import type { Lang } from '../../i18n/locale';
import { useCartStore } from '../../store/cartStore';
import { useMoney } from '../../store/currencyStore';
import { useAddFeedback } from '../../hooks/useAddFeedback';
import { plusOne } from '../../lib/plusOne';

type Props = {
  bundleId: string;
  name: string;
  tiers: BundleTier[];
  labels: { tiers: [string, string]; cta: string; offer: string; save: string };
  discount: number;
  lang?: Lang;
};

export default function BundleBuyBox({ bundleId, name, tiers, labels, discount, lang = 'fr' }: Props) {
  const [picked, setPicked] = useState(0);
  const addCustom = useCartStore((s) => s.addCustom);
  const money = useMoney(lang);
  const { phase, run } = useAddFeedback();
  const t = ui(lang);
  const tier = tiers[picked];
  if (!tier) return null;

  const add = (el: HTMLElement) => {
    const group = `${bundleId}-${Date.now().toString(36)}`;
    plusOne(el, 3);
    run('bundle', () =>
      addCustom(
        tier.parts.map(({ product, pkg, unitMad }) => ({
          productId: product.id,
          priceLevelId: pkg.id ?? null,
          priceLevel: pkg.price_level,
          quantity: 1,
          minQty: 1,
          maxQty: 1,
          label: `${name} · ${product.name}`,
          packageLabel: packageLabel(pkg, lang),
          unitPriceMad: unitMad,
          collection: product.collection,
          pageImage: mediaUrl(product.page_image || product.product_image) || null,
          ref: product.ref,
          group,
          custom: { bundle: bundleId, discount, list_price_mad: pkg.price_mad },
        })),
      ),
    );
  };

  return (
    <div className="pdp__buy bundle-buy">
      {discount > 0 ? (
        <p className="bundle-buy__offer">
          <span>{labels.save}</span>
          {labels.offer}
        </p>
      ) : null}

      <div className="pdp__packs" role="radiogroup" aria-label="Format">
        {tiers.map((x, i) => (
          <button
            key={x.level}
            type="button"
            role="radio"
            aria-checked={picked === i}
            className={`pdp__pack-row${picked === i ? ' is-on' : ''}`}
            onClick={() => setPicked(i)}
          >
            <span>
              {labels.tiers[i] ?? labels.tiers[0]} · <span className="bundle-buy__kg">{weightLabel(x.weightG)}</span>
            </span>
            <strong>
              {x.listMad > x.priceMad ? <s className="bundle-buy__was">{money(x.listMad)}</s> : null} {money(x.priceMad)}
            </strong>
          </button>
        ))}
      </div>

      <p className="pdp__fulfill-short">{t.fulfillShort}</p>

      {SHOP_ONLINE ? (
      <div className="pdp__cta-row">
        <button
          type="button"
          className={`pdp__add bundle-buy__add${phase !== 'idle' ? ` is-${phase}` : ''}`}
          disabled={phase === 'adding'}
          onClick={(e) => add(e.currentTarget)}
        >
          {phase === 'adding' ? (
            t.addingCart
          ) : phase === 'added' ? (
            t.addedCart
          ) : (
            <>
              {labels.cta}
              <span className="pdp__add-price"> · {money(tier.priceMad)}</span>
            </>
          )}
        </button>
      </div>
      ) : null}
      {SHOP_ONLINE ? <div className="pdp__cta-spacer" aria-hidden="true" /> : null}
    </div>
  );
}
