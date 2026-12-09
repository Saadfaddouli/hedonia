import { useEffect, useMemo, useRef, useState } from 'react';
import type { HedoniaProduct, PricePackage } from '../../lib/catalog';
import { packageLabel } from '../../lib/catalog';
import { ui } from '../../i18n/copy';
import { localePath, type Lang } from '../../i18n/locale';
import { useCartStore } from '../../store/cartStore';
import { useMoney } from '../../store/currencyStore';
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
  const multi = packages.length > 1;
  const [qty, setQty] = useState(1);
  const [pickOpen, setPickOpen] = useState(false);
  const pickRef = useRef<HTMLDivElement>(null);
  const addProduct = useCartStore((s) => s.addProduct);
  const { phase, flashKey, run } = useAddFeedback();
  const t = ui(lang);
  const maisonHref = localePath(lang, '/maison');

  const solo: PricePackage | undefined = packages[0];
  const money = useMoney(lang);

  const addLabel = useMemo(() => {
    if (!solo) return t.addCart;
    if (multi) return `${t.addCart} — ${t.chooseFormat}`;
    return `${t.addCart} — ${packageLabel(solo, lang)}, ${money(solo.price_mad)}`;
  }, [solo, t.addCart, t.chooseFormat, multi, lang]);

  useEffect(() => {
    if (!pickOpen) return;
    const onDoc = (e: MouseEvent) => {
      if (!pickRef.current?.contains(e.target as Node)) setPickOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPickOpen(false);
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [pickOpen]);

  if (!solo) return null;

  const ctaLabel =
    phase === 'adding' ? t.addingCart : phase === 'added' ? t.addedCart : t.addCart;

  const addPkg = (pkg: PricePackage, key: string) => {
    setPickOpen(false);
    run(key, () => addProduct(product, pkg, qty, { openCart: false }));
  };

  return (
    <div className="pdp__buy">
      {multi ? (
        <div className="pdp__packs" role="list" aria-label={lang === 'en' ? 'Format' : 'Format'}>
          {packages.map((pkg, i) => (
            <div key={`${pkg.price_level}-${pkg.price_mad}-${i}`} className="pdp__pack-row" role="listitem">
              <span>{packageLabel(pkg, lang)}</span>
              <strong>{money(pkg.price_mad)}</strong>
            </div>
          ))}
        </div>
      ) : (
        <p className="pdp__price">{money(solo.price_mad)}</p>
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

        {multi ? (
          <div className={`pdp__add-wrap${pickOpen ? ' is-open' : ''}`} ref={pickRef}>
            <button
              type="button"
              className={`pdp__add${phase !== 'idle' && flashKey?.startsWith('pdp-') ? ` is-${phase}` : ''}`}
              aria-label={addLabel}
              aria-haspopup="listbox"
              aria-expanded={pickOpen}
              disabled={phase === 'adding'}
              onClick={() => {
                if (phase === 'adding') return;
                setPickOpen((o) => !o);
              }}
            >
              {phase === 'added' && flashKey?.startsWith('pdp-') ? (
                <span className="pdp__add-done">
                  <IconCheck />
                  {ctaLabel}
                </span>
              ) : (
                ctaLabel
              )}
            </button>
            {pickOpen ? (
              <ul className="pdp__add-menu" role="listbox" aria-label={t.chooseFormat}>
                {packages.map((pkg, i) => (
                  <li key={`${pkg.price_level}-${pkg.price_mad}-${i}`}>
                    <button
                      type="button"
                      role="option"
                      className="pdp__add-option"
                      onClick={() => addPkg(pkg, `pdp-${i}`)}
                    >
                      <span>{packageLabel(pkg, lang)}</span>
                      <strong>{money(pkg.price_mad)}</strong>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : (
          <button
            type="button"
            className={`pdp__add${phase !== 'idle' ? ` is-${phase}` : ''}`}
            aria-label={addLabel}
            disabled={phase === 'adding'}
            onClick={() => run('pdp', () => addProduct(product, solo, qty, { openCart: false }))}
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
        )}
      </div>
      <div className="pdp__cta-spacer" aria-hidden="true" />
    </div>
  );
}
