import { useCallback, useEffect, useState } from 'react';
import { formatMadLegal } from '../../lib/currency';
import { CARD_EVERY, CARD_MIN_MAD } from '../../lib/loyalty';
import {
  readStaffToken,
  staffCard,
  staffCheck,
  staffMarkPaid,
  staffOrders,
  staffRedeem,
  staffStamp,
  type StaffCard,
  type StaffOrder,
} from '../../lib/staffDesk';

type Tab = 'orders' | 'card';

const ERRORS: Record<string, string> = {
  staff_session_invalid: 'Accès réservé à l’équipe Hédonia.',
  card_not_found: 'Aucune carte sur ce numéro.',
  below_minimum: `Minimum ${CARD_MIN_MAD} MAD pour un tampon.`,
  reward_not_found: 'Coffret déjà remis.',
};

const FULFILLMENT: Record<string, string> = {
  courier: 'Coursier',
  pickup: 'Retrait boutique',
  parcel: 'Colis',
};

const PAYMENT: Record<string, string> = {
  onsite: 'Sur place',
  cheque: 'Chèque',
  transfer: 'Virement',
};

function errText(err: unknown) {
  const msg = err instanceof Error ? err.message : '';
  const key = Object.keys(ERRORS).find((k) => msg.includes(k));
  return key ? ERRORS[key] : 'Erreur de connexion.';
}

function when(iso: string) {
  return new Intl.DateTimeFormat('fr-MA', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).format(
    new Date(iso),
  );
}

const mad = (v: number | null | undefined) => formatMadLegal(Number(v || 0));

function OrderDetail({ o }: { o: StaffOrder }) {
  const rows: [string, string][] = [
    ['Téléphone', o.phone],
    ['Réception', [FULFILLMENT[o.fulfillment] || o.fulfillment, o.address || o.place_label].filter(Boolean).join(' · ')],
    ['Paiement', PAYMENT[o.payment || ''] || '—'],
  ];
  if (o.company) rows.push(['Société', [o.company, o.client_ice].filter(Boolean).join(' · ')]);
  if (o.want_invoice) rows.push(['Facture', 'Demandée']);
  if (o.is_gift)
    rows.push([
      'Cadeau',
      [o.recipient_name, o.recipient_phone, o.hide_prices ? 'sans prix' : ''].filter(Boolean).join(' · '),
    ]);
  if (o.card_message) rows.push(['Message', o.card_message]);
  if (o.fee_pending) rows.push(['Livraison', 'Frais à confirmer']);
  else if (Number(o.delivery_fee_mad) > 0) rows.push(['Livraison', mad(o.delivery_fee_mad)]);

  return (
    <div className="staff__detail">
      <ul className="staff__lines">
        {(o.lines || []).map((l, i) => (
          <li key={i}>
            <span>
              {l.quantity} × {l.label}
            </span>
            <span>{mad(l.unit_price_mad * l.quantity)}</span>
          </li>
        ))}
      </ul>
      <dl className="staff__facts">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export default function StaffDesk() {
  const [token, setToken] = useState('');
  const [denied, setDenied] = useState(false);
  const [tab, setTab] = useState<Tab>('orders');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const [orders, setOrders] = useState<StaffOrder[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [flash, setFlash] = useState<Record<string, string>>({});

  const [lookup, setLookup] = useState('');
  const [card, setCard] = useState<StaffCard | null>(null);
  const [amount, setAmount] = useState('');
  const [cardNote, setCardNote] = useState<string | null>(null);

  const openCard = useCallback(async (t: string, key: string) => {
    setError(null);
    setCardNote(null);
    setBusy('card');
    try {
      setCard(await staffCard(t, key));
    } catch (err) {
      setCard(null);
      setError(errText(err));
    } finally {
      setBusy(null);
    }
  }, []);

  useEffect(() => {
    const t = readStaffToken();
    if (!t) return;
    const params = new URLSearchParams(window.location.search);
    const carte = params.get('carte') || '';
    staffCheck(t)
      .then(() => {
        setToken(t);
        staffOrders(t).then(setOrders).catch((err) => setError(errText(err)));
        if (carte) {
          setTab('card');
          void openCard(t, carte);
          window.history.replaceState(null, '', window.location.pathname);
        }
      })
      .catch(() => setDenied(true));
  }, [openCard]);

  async function onPaid(o: StaffOrder) {
    setError(null);
    setBusy(o.id);
    try {
      const r = await staffMarkPaid(token, o.id);
      setFlash((f) => ({
        ...f,
        [o.id]: r.stamps ? `+${r.stamps} tampon${r.stamps > 1 ? 's' : ''}` : r.has_card ? '' : 'sans carte',
      }));
      setOrders(await staffOrders(token));
    } catch (err) {
      setError(errText(err));
    } finally {
      setBusy(null);
    }
  }

  async function onStamp(e: React.FormEvent) {
    e.preventDefault();
    if (!card) return;
    const value = Number(amount.replace(/\s/g, '').replace(',', '.'));
    if (!Number.isFinite(value) || value < CARD_MIN_MAD) {
      setError(ERRORS.below_minimum);
      return;
    }
    setError(null);
    setBusy('stamp');
    try {
      const r = await staffStamp(token, card.card_id, value);
      setCard({ ...card, ...r });
      setAmount('');
      setCardNote(`+${r.stamps} tampon${r.stamps > 1 ? 's' : ''}`);
    } catch (err) {
      setError(errText(err));
    } finally {
      setBusy(null);
    }
  }

  async function onRedeem(rewardId: string) {
    if (!card) return;
    setError(null);
    setBusy(rewardId);
    try {
      const r = await staffRedeem(token, rewardId);
      setCard({ ...card, ...r });
      setCardNote('Coffret remis');
    } catch (err) {
      setError(errText(err));
    } finally {
      setBusy(null);
    }
  }

  if (denied) {
    return (
      <section className="staff staff--empty">
        <p className="club__line">{ERRORS.staff_session_invalid}</p>
      </section>
    );
  }

  if (!token) return <section className="staff" aria-hidden />;

  return (
    <section className="staff">
      <nav className="staff__tabs" aria-label="Équipe">
        <button type="button" className={tab === 'orders' ? 'is-on' : ''} onClick={() => setTab('orders')}>
          Commandes
        </button>
        <button type="button" className={tab === 'card' ? 'is-on' : ''} onClick={() => setTab('card')}>
          Cartes
        </button>
      </nav>

      {error ? <p className="club__error">{error}</p> : null}

      {tab === 'orders' ? (
        <ul className="staff__list">
          {orders.map((o) => {
            const open = openId === o.id;
            return (
              <li key={o.id} className={`staff__row${o.paid_at ? ' is-paid' : ''}${open ? ' is-open' : ''}`}>
                <button
                  type="button"
                  className="staff__sum"
                  aria-expanded={open}
                  onClick={() => setOpenId(open ? null : o.id)}
                >
                  <span className="staff__who">
                    <strong>{o.company || o.name || '—'}</strong>
                    <span>
                      {o.ref} · {when(o.created_at)}
                    </span>
                  </span>
                  <span className="staff__amount">{mad(o.total_mad)}</span>
                  <span className="staff__chev" aria-hidden="true" />
                </button>

                {open ? <OrderDetail o={o} /> : null}

                <p className="staff__state">
                  {o.paid_at ? (
                    <span>
                      Payée
                      {flash[o.id] ? ` · ${flash[o.id]}` : o.stamped ? ' · tamponnée' : ''}
                    </span>
                  ) : (
                    <button type="button" disabled={busy === o.id} onClick={() => void onPaid(o)}>
                      {busy === o.id ? '…' : 'Marquer payée'}
                    </button>
                  )}
                </p>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="staff__card">
          <form
            className="staff__lookup"
            onSubmit={(e) => {
              e.preventDefault();
              if (lookup.trim()) void openCard(token, lookup.trim());
            }}
          >
            <input
              className="club__input"
              type="tel"
              inputMode="tel"
              placeholder="Téléphone du client"
              aria-label="Téléphone du client"
              value={lookup}
              onChange={(e) => setLookup(e.target.value)}
            />
            <button type="submit" className="club__go" disabled={busy === 'card'}>
              Ouvrir
            </button>
          </form>

          {card ? (
            <div className="staff__member">
              <p className="staff__member-name">{card.name || card.phone}</p>
              <p className="staff__member-meta">
                {card.phone} · {card.slots.length}/{CARD_EVERY}
              </p>
              <p className="staff__dots" aria-label={`${card.slots.length} sur ${CARD_EVERY}`}>
                {Array.from({ length: CARD_EVERY }, (_, i) => (
                  <span key={i} className={i < card.slots.length ? 'is-on' : ''} />
                ))}
              </p>

              {card.rewards.map((r) => (
                <p key={r.id} className="staff__reward">
                  <span>Coffret à remettre · {mad(r.value_mad)}</span>
                  <button type="button" disabled={busy === r.id} onClick={() => void onRedeem(r.id)}>
                    Remis
                  </button>
                </p>
              ))}

              <form className="staff__lookup" onSubmit={(e) => void onStamp(e)}>
                <input
                  className="club__input"
                  type="text"
                  inputMode="decimal"
                  placeholder="Montant de l’achat, MAD"
                  aria-label="Montant de l’achat"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
                <button type="submit" className="club__go" disabled={busy === 'stamp'}>
                  Tamponner
                </button>
              </form>
              {cardNote ? <p className="staff__note">{cardNote}</p> : null}
            </div>
          ) : null}
        </div>
      )}
    </section>
  );
}
