import { useEffect } from 'react';
import { ui } from '../../../i18n/copy';
import type { Fulfillment } from '../../../lib/submitOrder';
import type { OrderStatus } from '../../../lib/orderTrack';
import type { StaffOrder } from '../../../lib/staffDesk';
import OrderTracker, { stepLabel } from '../../shop/OrderTracker';
import { FULFILLMENT, PAYMENT, mad, nextStatus, when } from './staffText';

const t = ui('fr');

type Props = {
  order: StaffOrder;
  busy: boolean;
  flash?: string;
  onClose: () => void;
  onStatus: (status: OrderStatus) => void;
  onLine: (index: number, patch: { quantity?: number; removed?: boolean }) => void;
  onPaid: () => void;
};

export default function OrderDrawer({ order: o, busy, flash, onClose, onStatus, onLine, onPaid }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const mode = o.fulfillment as Fulfillment;
  const next = nextStatus(o.status);
  const locked = o.status === 'delivered' || o.status === 'cancelled';

  const facts: [string, React.ReactNode][] = [
    ['Téléphone', <a href={`tel:${o.phone}`}>{o.phone}</a>],
    ['Réception', [FULFILLMENT[o.fulfillment] || o.fulfillment, o.address || o.place_label].filter(Boolean).join(' · ')],
    ['Paiement', [PAYMENT[o.payment || ''] || '—', o.paid_at ? 'payée' : ''].filter(Boolean).join(' · ')],
  ];
  if (o.company) facts.push(['Société', [o.company, o.client_ice].filter(Boolean).join(' · ')]);
  if (o.is_gift)
    facts.push(['Cadeau', [o.recipient_name, o.recipient_phone, o.hide_prices ? 'sans prix' : ''].filter(Boolean).join(' · ')]);
  if (o.card_message) facts.push(['Message', o.card_message]);
  if (o.fee_pending) facts.push(['Livraison', 'Frais à confirmer']);
  else if (Number(o.delivery_fee_mad) > 0) facts.push(['Livraison', mad(o.delivery_fee_mad)]);

  return (
    <div className="desk" role="dialog" aria-modal="true" aria-label={`Commande ${o.ref}`}>
      <button type="button" className="desk__scrim" aria-label="Fermer" onClick={onClose} />
      <div className="desk__panel">
        <header className="desk__head">
          <div>
            <p className="desk__ref">{o.ref}</p>
            <h2>{o.company || o.name || '—'}</h2>
            <p className="desk__when">{when(o.created_at)}</p>
          </div>
          <button type="button" className="desk__x" aria-label="Fermer" onClick={onClose}>
            ×
          </button>
        </header>

        <div className="desk__body">
          <OrderTracker t={t} status={o.status} fulfillment={mode} />

          <ul className="desk__lines">
            {o.lines.map((l, i) => (
              <li key={i} className={l.removed ? 'is-off' : undefined}>
                <span className="desk__label">{l.label}</span>
                {l.removed ? (
                  <em>{t.trackUnavailable}</em>
                ) : (
                  <span className="desk__qty">
                    <button
                      type="button"
                      aria-label="Moins"
                      disabled={locked || busy || l.quantity <= 1}
                      onClick={() => onLine(i, { quantity: l.quantity - 1 })}
                    >
                      −
                    </button>
                    <b>{l.quantity}</b>
                    <button
                      type="button"
                      aria-label="Plus"
                      disabled={locked || busy}
                      onClick={() => onLine(i, { quantity: l.quantity + 1 })}
                    >
                      +
                    </button>
                  </span>
                )}
                <span className="desk__price">{l.removed ? '' : mad(l.unit_price_mad * l.quantity)}</span>
                <button
                  type="button"
                  className="desk__drop"
                  disabled={locked || busy}
                  onClick={() => onLine(i, { removed: !l.removed })}
                >
                  {l.removed ? 'Remettre' : 'Indispo'}
                </button>
              </li>
            ))}
          </ul>

          <p className="desk__total">
            <span>Total TTC</span>
            <b>{mad(o.total_mad)}</b>
          </p>

          <dl className="desk__facts">
            {facts.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>

          {flash ? <p className="desk__flash">{flash}</p> : null}
        </div>

        <footer className="desk__foot">
          {o.status === 'cancelled' ? (
            <button type="button" className="desk__ghost" disabled={busy} onClick={() => onStatus('received')}>
              Rouvrir
            </button>
          ) : (
            <>
              {!locked ? (
                <button
                  type="button"
                  className="desk__ghost"
                  disabled={busy}
                  onClick={() => window.confirm(`Annuler ${o.ref} ?`) && onStatus('cancelled')}
                >
                  Annuler
                </button>
              ) : null}
              {!o.paid_at ? (
                <button type="button" className="desk__ghost" disabled={busy} onClick={onPaid}>
                  Marquer payée
                </button>
              ) : null}
              {next ? (
                <button type="button" className="desk__go" disabled={busy} onClick={() => onStatus(next)}>
                  {busy ? '…' : stepLabel(t, next, mode)}
                </button>
              ) : (
                <p className="desk__end">{stepLabel(t, o.status, mode)}</p>
              )}
            </>
          )}
        </footer>
      </div>
    </div>
  );
}
