import { useEffect, useState } from 'react';
import PhoneInput, { isValidPhoneNumber, type Value as PhoneValue } from 'react-phone-number-input';
import 'react-phone-number-input/style.css';
import { ui } from '../../i18n/copy';
import { localePath, type Lang } from '../../i18n/locale';
import {
  clubEndsLabel,
  clubOfferLive,
  joinLoyaltyClub,
  readClubJoined,
  readClubPhone,
  rememberClubPhone,
} from '../../lib/loyalty';
import { mediaUrl } from '../../lib/media';

type Props = {
  lang: Lang;
  open: boolean;
  onClose: () => void;
  /** Téléphone déjà saisi (commande) — verrouille le champ. */
  phone?: string;
  contactName?: string;
  orderId?: string | null;
  source?: string;
};

export default function ClubAside({
  lang,
  open,
  onClose,
  phone: phoneProp,
  contactName: nameProp,
  orderId,
  source = 'aside',
}: Props) {
  const t = ui(lang);
  const en = lang === 'en';
  const [name, setName] = useState('');
  const [phone, setPhone] = useState<PhoneValue | undefined>();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setDone(readClubJoined());
    if (nameProp?.trim()) setName(nameProp.trim());
    const known = (phoneProp || readClubPhone()).trim();
    if (known) setPhone(known as PhoneValue);
  }, [open, phoneProp, nameProp]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  const live = clubOfferLive();

  const lockedPhone = Boolean(phoneProp && isValidPhoneNumber(phoneProp));
  const tel = (lockedPhone ? phoneProp : phone)?.trim() || '';

  async function onJoin(e?: React.FormEvent) {
    e?.preventDefault();
    setError(null);
    if (name.trim().length < 2) {
      setError(t.needName);
      return;
    }
    if (!tel || !isValidPhoneNumber(tel)) {
      setError(t.needPhone);
      return;
    }
    setBusy(true);
    try {
      rememberClubPhone(tel);
      await joinLoyaltyClub({
        phone: tel,
        contactName: name.trim(),
        lang,
        source,
        orderId,
      });
      setDone(true);
      window.location.href = localePath(lang, '/club');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (/invalid_phone/i.test(msg)) setError(t.needPhone);
      else setError(t.sendFail);
    } finally {
      setBusy(false);
    }
  }

  return (
    <aside className="nl-aside nl-aside--club" aria-label={t.clubTeaser} role="dialog">
      <button type="button" className="nl-aside__close" aria-label={t.close} onClick={onClose}>
        ×
      </button>
      <div className="nl-aside__media" aria-hidden="true">
        <img
          src={mediaUrl('/images/maison/hedonia-epicerie-fine-vitrine-fetes-casablanca.jpg')}
          alt=""
          width={900}
          height={600}
        />
      </div>
      <div className="nl-aside__body">
        <p className="nl-aside__eyebrow">{t.clubTeaser}</p>
        <h2 className="nl-aside__title">
          {!live
            ? t.clubPostLine
            : lang === 'en'
              ? `Purchases count double until ${clubEndsLabel(lang)}`
              : lang === 'es'
                ? `Compras cuentan doble hasta el ${clubEndsLabel(lang)}`
                : `Achats comptés double jusqu’au ${clubEndsLabel(lang)}`}
        </h2>
        {live ? <p className="nl-aside__hint">{t.clubPostLine}</p> : null}

        {done ? (
          <a className="nl-aside__submit" href={localePath(lang, '/club')}>
            {t.clubDone}
          </a>
        ) : (
          <form className="nl-aside__form" onSubmit={(e) => void onJoin(e)} noValidate>
            <p className="nl-aside__hint">{en ? '* Required' : '* Obligatoire'}</p>

            <label className="nl-aside__label" htmlFor="club-name">
              {t.fieldName} *
            </label>
            <input
              id="club-name"
              className="nl-aside__input"
              type="text"
              name="name"
              autoComplete="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />

            <label className="nl-aside__label" htmlFor="club-phone">
              {t.fieldPhone} *
            </label>
            {lockedPhone ? (
              <p className="nl-aside__done">{tel}</p>
            ) : (
              <PhoneInput
                id="club-phone"
                international
                defaultCountry="MA"
                countryCallingCodeEditable={false}
                value={phone}
                onChange={setPhone}
                className="nl-aside__phone"
                numberInputProps={{
                  name: 'phone',
                  autoComplete: 'tel',
                  required: true,
                }}
              />
            )}

            {error ? <p className="nl-aside__error">{error}</p> : null}

            <button type="submit" className="nl-aside__submit" disabled={busy}>
              {busy ? t.sending : t.clubActivate}
            </button>
          </form>
        )}
      </div>
    </aside>
  );
}
