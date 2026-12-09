import { useMemo, useState } from 'react';
import type { HedoniaProduct, PricePackage } from '../../lib/catalog';
import { formatPrice, packageLabel } from '../../lib/catalog';
import { ui } from '../../i18n/copy';
import { localePath, type Lang } from '../../i18n/locale';
import { useCartStore } from '../../store/cartStore';
import { useAddFeedback } from '../../hooks/useAddFeedback';

type Props = {
  product: HedoniaProduct;
  lang?: Lang;
};

function IconCheck() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" width="16" height="16">
      <path fill="none" stroke="currentColor" strokeWidth="1.6" d="M5 12.5 9.5 17 19 7.5" />
    </svg>
  );
}

export default function ProductBuyBox({ product, lang = 'fr' }: Props) {
  const packages = product.packages || [];
  const [pkgIndex, setPkgIndex] = useState(0);
  const [qty, setQty] = useState(1);
  const [packOpen, setPackOpen] = useState(false);
  const addProduct = useCartStore((s) => s.addProduct);
  const { phase, run } = useAddFeedback();
  const t = ui(lang);
  const maisonHref = localePath(lang, '/maison');

  const selected: PricePackage | undefined = packages[pkgIndex] || packages[0];
  const money = (n: number) => formatPrice(n, lang);
  const addLabel = useMemo(() => {
    if (!selected) return t.addCart;
    return `${t.addCart} — ${packageLabel(selected)}, ${money(selected.price_mad)}`;
  }, [selected, t.addCart, lang]);

  if (!selected) return null;

  const ctaLabel =
    phase === 'adding' ? t.addingCart : phase === 'added' ? t.addedCart : t.addCart;

  return (
    <div className="pdp__buy">
      {packages.length > 1 ? (
        <div className={`pdp__pack-select${packOpen ? ' is-open' : ''}`}>
          <p className="pdp__pack-label">{lang === 'en' ? 'Format' : 'Format'}</p>
          <button
            type="button"
            className="pdp__pack-trigger"
            aria-haspopup="listbox"
            aria-expanded={packOpen}
            onClick={() => setPackOpen((o) => !o)}
          >
            <span>
              {packageLabel(selected)}
              <em> · {money(selected.price_mad)}</em>
            </span>
            <span className="pdp__pack-caret" aria-hidden="true" />
          </button>
          {packOpen ? (
            <ul className="pdp__pack-menu" role="listbox" aria-label={lang === 'en' ? 'Format' : 'Format'}>
              {packages.map((pkg, i) => (
                <li key={`${pkg.price_level}-${pkg.price_mad}-${i}`}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={i === pkgIndex}
                    className={`pdp__pack-option${i === pkgIndex ? ' is-on' : ''}`}
                    onClick={() => {
                      setPkgIndex(i);
                      setPackOpen(false);
                    }}
                  >
                    <span>{packageLabel(pkg)}</span>
                    <strong>{money(pkg.price_mad)}</strong>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : (
        <p className="pdp__price">{money(selected.price_mad)}</p>
      )}

      <div className="pdp__fulfill" aria-label={t.fulfillTitle}>
        <div className="pdp__fulfill-row">
          <p className="pdp__fulfill-label">{t.fulfillHome}</p>
          <p className="pdp__fulfill-status">
            <span className="pdp__fulfill-dot" aria-hidden="true" />
            {t.fulfillHomeStatus}
          </p>
        </div>
        <div className="pdp__fulfill-row">
          <p className="pdp__fulfill-label">{t.fulfillPickup}</p>
          <p className="pdp__fulfill-status">
            <span className="pdp__fulfill-dot" aria-hidden="true" />
            {t.fulfillPickupStatus}
          </p>
          <a className="pdp__fulfill-link" href={maisonHref}>
            {t.fulfillPickupLink}
          </a>
        </div>
        <div className="pdp__fulfill-row">
          <p className="pdp__fulfill-label">{t.fulfillCourier}</p>
          <p className="pdp__fulfill-status">
            <span className="pdp__fulfill-dot" aria-hidden="true" />
            {t.fulfillCourierStatus}
          </p>
        </div>
      </div>

      <div className="pdp__cta-row">
        <div className="pdp__qty" aria-label={t.qty}>
          <button
            type="button"
            aria-label="−"
            disabled={qty <= 1}
            onClick={() => setQty((q) => Math.max(1, q - 1))}
          >
            −
          </button>
          <span>{qty}</span>
          <button type="button" aria-label="+" onClick={() => setQty((q) => Math.min(99, q + 1))}>
            +
          </button>
        </div>
        <button
          type="button"
          className={`pdp__add${phase !== 'idle' ? ` is-${phase}` : ''}`}
          aria-label={addLabel}
          disabled={phase === 'adding'}
          onClick={() =>
            run('pdp', () => addProduct(product, selected, qty, { openCart: false }))
          }
        >
          {phase === 'added' ? (
            <span className="pdp__add-done">
              <IconCheck />
              {ctaLabel}
            </span>
          ) : (
            ctaLabel
          )}
        </button>
      </div>
    </div>
  );
}
