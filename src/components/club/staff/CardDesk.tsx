import { useCallback, useEffect, useState } from 'react';
import { CARD_EVERY, CARD_MIN_MAD } from '../../../lib/loyalty';
import { staffCard, staffRedeem, staffStamp, type StaffCard } from '../../../lib/staffDesk';
import { ERRORS, errText, mad } from './staffText';

type Props = { token: string; initial?: string; onError: (msg: string | null) => void };

export default function CardDesk({ token, initial, onError }: Props) {
  const [lookup, setLookup] = useState('');
  const [card, setCard] = useState<StaffCard | null>(null);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const openCard = useCallback(
    async (key: string) => {
      onError(null);
      setNote(null);
      setBusy('card');
      try {
        setCard(await staffCard(token, key));
      } catch (err) {
        setCard(null);
        onError(errText(err));
      } finally {
        setBusy(null);
      }
    },
    [token, onError],
  );

  useEffect(() => {
    if (initial) void openCard(initial);
  }, [initial, openCard]);

  async function onStamp(e: React.FormEvent) {
    e.preventDefault();
    if (!card) return;
    const value = Number(amount.replace(/\s/g, '').replace(',', '.'));
    if (!Number.isFinite(value) || value < CARD_MIN_MAD) {
      onError(ERRORS.below_minimum);
      return;
    }
    onError(null);
    setBusy('stamp');
    try {
      const r = await staffStamp(token, card.card_id, value);
      setCard({ ...card, ...r });
      setAmount('');
      setNote(`+${r.stamps} tampon${r.stamps > 1 ? 's' : ''}`);
    } catch (err) {
      onError(errText(err));
    } finally {
      setBusy(null);
    }
  }

  async function onRedeem(rewardId: string) {
    if (!card) return;
    onError(null);
    setBusy(rewardId);
    try {
      const r = await staffRedeem(token, rewardId);
      setCard({ ...card, ...r });
      setNote('Coffret remis');
    } catch (err) {
      onError(errText(err));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="staff__card">
      <form
        className="staff__lookup"
        onSubmit={(e) => {
          e.preventDefault();
          if (lookup.trim()) void openCard(lookup.trim());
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
          {note ? <p className="staff__note">{note}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
