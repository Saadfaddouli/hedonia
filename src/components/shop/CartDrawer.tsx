import { cartCount, cartTotalMad, useCartStore } from '../../store/cartStore';
import { useCheckoutMoney } from '../../store/currencyStore';
import { ui } from '../../i18n/copy';
import { localePath, type Lang } from '../../i18n/locale';

function IconTrash() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" width="16" height="16">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        d="M5 7.5h14M9.5 7.5V5.8h5v1.7M8.2 7.5l.7 11h6.2l.7-11"
      />
    </svg>
  );
}

function IconTruck() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" width="18" height="18">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
        d="M3.5 15.5h9.5l2.2-5.2h3.3l2 3.2H22M8 18.5a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4Zm9.5 0a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4Z"
      />
      <path fill="none" stroke="currentColor" strokeWidth="1.2" d="M3.5 15.5 6 8.5h5.2l1.8 4" />
    </svg>
  );
}

export default function CartDrawer({ lang = 'fr' }: { lang?: Lang }) {
  const lines = useCartStore((s) => s.lines);
  const isOpen = useCartStore((s) => s.isOpen);
  const setOpen = useCartStore((s) => s.setOpen);
  const removeLine = useCartStore((s) => s.removeLine);
  const setLineQuantity = useCartStore((s) => s.setLineQuantity);
  const lastSyncError = useCartStore((s) => s.lastSyncError);
  const t = ui(lang);

  const total = cartTotalMad(lines);
  const count = cartCount(lines);
  const money = useCheckoutMoney(lang);
  const bagHref = localePath(lang, '/commande');

  return (
    <>
      <div
        className={`cart-scrim${isOpen ? ' is-on' : ''}`}
        onClick={() => setOpen(false)}
        aria-hidden={!isOpen}
      />

      <aside
        className={`cart-drawer${isOpen ? ' is-open' : ''}`}
        aria-hidden={!isOpen}
        aria-label={t.cart}
      >
        <header className="cart-drawer__head">
          <div>
            <p className="cart-drawer__eyebrow">
              {t.selection} ({count})
            </p>
            <h2 className="cart-drawer__title">{t.cart}</h2>
          </div>
          <button type="button" className="cart-drawer__close" onClick={() => setOpen(false)} aria-label={t.close}>
            ×
          </button>
        </header>

        {lines.length === 0 ? (
          <p className="cart-drawer__empty">{t.empty}</p>
        ) : (
          <ul className="cart-lines">
            {lines.map((line) => (
              <li key={line.lineId} className="cart-line">
                {line.pageImage ? (
                  <img
                    className="cart-line__img"
                    src={line.pageImage}
                    alt=""
                    width={72}
                    height={96}
                    loading="lazy"
                  />
                ) : (
                  <span className="cart-line__ph" aria-hidden="true" />
                )}
                <div className="cart-line__body">
                  <div className="cart-line__top">
                    <p className="cart-line__name">{line.label}</p>
                    <button
                      type="button"
                      className="cart-line__trash"
                      aria-label={t.remove}
                      onClick={() => removeLine(line.lineId)}
                    >
                      <IconTrash />
                    </button>
                  </div>
                  <p className="cart-line__meta">
                    {line.collection}
                    {line.ref ? ` · ${line.ref}` : ''}
                  </p>
                  <p className="cart-line__price">{money.mad(line.unitPriceMad * line.quantity)}</p>
                  <div className="cart-line__row">
                    <span className="cart-line__qty-label">{t.qty}</span>
                    <label className="cart-line__qty">
                      <span className="sr-only">{t.qty}</span>
                      <button
                        type="button"
                        onClick={() => setLineQuantity(line.lineId, line.quantity - 1)}
                        disabled={line.quantity <= (line.minQty ?? 1)}
                      >
                        −
                      </button>
                      <span>{line.quantity}</span>
                      <button
                        type="button"
                        onClick={() => setLineQuantity(line.lineId, line.quantity + 1)}
                        disabled={line.quantity >= (line.maxQty ?? 99)}
                      >
                        +
                      </button>
                    </label>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}

        <footer className="cart-drawer__foot">
          {lines.length > 0 ? (
            <div className="cart-drawer__ship">
              <span className="cart-drawer__ship-ico" aria-hidden="true">
                <IconTruck />
              </span>
              <p>{t.shipOffer}</p>
              <div className="cart-drawer__ship-bar" aria-hidden="true">
                <span />
              </div>
            </div>
          ) : null}

          {lastSyncError ? <p className="cart-drawer__err">{t.syncFail}</p> : null}

          <div className="cart-drawer__total">
            <span>{t.totalTtc}</span>
            <strong>{money.mad(total)}</strong>
          </div>
          {money.foreign && lines.length > 0 ? (
            <p className="cart-drawer__fx">
              <span>{t.fxEquiv.replace('{amount}', money.target(total))}</span>
              <span>{t.fxRate.replace('{rate}', money.rateLabel)}</span>
            </p>
          ) : null}

          {lines.length > 0 ? (
            <a className="cart-drawer__cta" href={bagHref} onClick={() => setOpen(false)}>
              {t.viewBag}
            </a>
          ) : null}
        </footer>
      </aside>
    </>
  );
}
