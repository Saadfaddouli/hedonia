import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import PhoneInput, { isValidPhoneNumber, type Value as PhoneValue } from 'react-phone-number-input';
import 'react-phone-number-input/style.css';
import type { Lang } from '../../i18n/locale';
import { formatMadLegal } from '../../lib/currency';
import {
  CARD_EVERY,
  activateCard,
  fetchCard,
  forgetCard,
  readCardToken,
  readClubPhone,
  type LoyaltyCard,
} from '../../lib/loyalty';
import { clubCopy } from './clubCopy';

const SEEN_KEY = 'hedonia-card-seen';

const DEMO: LoyaltyCard = {
  card_token: '',
  name: null,
  phone: '',
  total: 0,
  slots: [],
  rewards: [],
  pending: 0,
  since: '',
};

function readSeen(): number {
  try {
    return Number(window.localStorage.getItem(SEEN_KEY) || '0') || 0;
  } catch {
    return 0;
  }
}

function writeSeen(n: number) {
  try {
    window.localStorage.setItem(SEEN_KEY, String(n));
  } catch {
    /* ignore */
  }
}

function PralineIcon() {
  return (
    <svg className="club-slot__praline" viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="25" r="19" fill="currentColor" />
      <path
        className="club-slot__drizzle"
        d="M12 15c4-3 7 3 11 0s7-3 11 0 3 1 4 0"
      />
    </svg>
  );
}

function GiftIcon() {
  return (
    <svg className="club-slot__gift" viewBox="0 0 48 48" aria-hidden="true">
      <path d="M8 19h32v7H8zM11 26h26v15H11zM24 19v22" />
      <path d="M24 19c-3-6-11-8-11-3s8 3 11 3c3 0 11 2 11-3s-8-3-11 3z" />
    </svg>
  );
}

const HOW_PATHS: Record<string, string> = {
  bag: 'M5 8h14l-1 12H6L5 8zM9 8V6a3 3 0 0 1 6 0v2',
  coin: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM14.5 9.5c-.4-1-1.3-1.5-2.5-1.5-1.5 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.8 2.5 2-1 2-2.5 2c-1.2 0-2.1-.5-2.5-1.5M12 6.5v11',
  gift: 'M4 9h16v4H4zM6 13h12v8H6zM12 9v12M12 9c-2-4-7-4-6-1s6 1 6 1c0 0 5 2 6-1s-4-3-6 1z',
  store: 'M4 10h16M5 10l1-5h12l1 5M6 10v10h12V10M10 20v-5h4v5',
};

function HowIcon({ name }: { name: string }) {
  return (
    <svg className="club__how-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d={HOW_PATHS[name]} />
    </svg>
  );
}

function Barcode({ code }: { code: string }) {
  const bars: { x: number; w: number }[] = [];
  let x = 0;
  for (let i = 0; x < 200; i += 1) {
    const n = code.charCodeAt(i % code.length) + i * 7;
    const w = 1 + (n % 3);
    bars.push({ x, w });
    x += w + 1 + ((n >> 2) % 3);
  }
  return (
    <svg className="club-card__barcode" viewBox="0 0 200 20" preserveAspectRatio="none" aria-hidden="true">
      {bars.map((b) => (
        <rect key={b.x} x={b.x} y="0" width={b.w} height="20" />
      ))}
    </svg>
  );
}

export default function ClubCard({ lang }: { lang: Lang }) {
  const c = clubCopy(lang);
  const [card, setCard] = useState<LoyaltyCard | null>(null);
  const [booting, setBooting] = useState(true);
  const [flipped, setFlipped] = useState(false);
  const [fresh, setFresh] = useState(0);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState<PhoneValue | undefined>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const [hold, setHold] = useState(false);

  useEffect(() => {
    if (booting || hold || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setTimeout(() => setFlipped((f) => !f), 5000);
    return () => window.clearTimeout(id);
  }, [booting, hold, flipped]);

  const show = useCallback((next: LoyaltyCard, intro: boolean) => {
    const seen = readSeen();
    setFresh(next.total > seen ? Math.min(next.total - seen, CARD_EVERY) : 0);
    writeSeen(next.total);
    setCard(next);
    if (intro) window.setTimeout(() => setFlipped(true), 900);
    else setFlipped(true);
  }, []);

  useEffect(() => {
    const known = readClubPhone();
    if (known) setPhone(known as PhoneValue);
    const token = readCardToken();
    if (!token) {
      setBooting(false);
      return;
    }
    fetchCard(token)
      .then((next) => show(next, true))
      .catch(() => forgetCard())
      .finally(() => setBooting(false));
  }, [show]);

  async function onOpen(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const tel = phone?.trim() || '';
    if (!tel || !isValidPhoneNumber(tel)) {
      setError(c.needPhone);
      return;
    }
    setBusy(true);
    try {
      const next = await activateCard({ phone: tel, name, lang });
      show(next, true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      setError(/invalid_phone/.test(msg) ? c.needPhone : c.fail);
    } finally {
      setBusy(false);
    }
  }

  function onTilt(e: PointerEvent<HTMLDivElement>) {
    const el = tiltRef.current;
    if (!el || e.pointerType === 'touch') return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.style.setProperty('--rx', `${(0.5 - y) * 12}deg`);
    el.style.setProperty('--ry', `${(x - 0.5) * 16}deg`);
    el.style.setProperty('--gx', `${x * 100}%`);
    el.style.setProperty('--gy', `${y * 100}%`);
    el.dataset.tilt = 'on';
  }

  function onTiltEnd() {
    const el = tiltRef.current;
    if (!el) return;
    el.style.setProperty('--rx', '0deg');
    el.style.setProperty('--ry', '0deg');
    delete el.dataset.tilt;
  }

  const view = card || DEMO;
  const filled = Math.min(view.slots.length, CARD_EVERY);
  const remain = CARD_EVERY - filled;
  const reward = view.rewards[0];
  return (
    <section className={`club${card ? ' is-open' : ''}${booting ? ' is-booting' : ''}`}>
      <h1 className="club__sr">
        {c.eyebrow} — {c.rule}
      </h1>

      <div
        ref={tiltRef}
        className="club__stage"
        onPointerMove={onTilt}
        onPointerEnter={() => setHold(true)}
        onPointerLeave={() => {
          onTiltEnd();
          setHold(false);
        }}
        onFocus={() => setHold(true)}
        onBlur={() => setHold(false)}
      >
        <button
          type="button"
          className={`club-card${flipped ? ' is-flipped' : ''}`}
          onClick={() => card && setFlipped((f) => !f)}
          aria-label={c.flip}
          disabled={!card}
        >
          <span className="club-card__face club-card__face--front">
            <span className="club-card__zellige" aria-hidden="true" />
            <span className="club-card__sheen" aria-hidden="true" />
            <span className="club-card__top">
              <img className="club-card__logo" src="/images/hedonia-lockup.svg" alt="Hédonia" width={168} height={51} />
              <span className="club-card__hello">{c.eyebrow}</span>
            </span>
            <span className="club-card__bottom">
              <span className="club-card__holder">
                <span className="club-card__name">{view.name || '\u00a0'}</span>
                {card ? null : <span className="club-card__since">{c.ruleMin}</span>}
              </span>
            </span>
          </span>

          <span className="club-card__face club-card__face--back">
            <span className="club-card__zellige" aria-hidden="true" />
            <span className="club-card__sheen" aria-hidden="true" />
            <span className="club-card__top">
              <span className="club-card__hello">{c.eyebrow}</span>
              <span className="club-card__rule" aria-label={c.rule}>
                <b>{CARD_EVERY}</b>
                <span>{c.ruleA}</span>
                <i>=</i>
                <b>1</b>
                <span>{c.ruleB}</span>
              </span>
            </span>
            <span className="club-card__remain">
              {reward ? c.reward(formatMadLegal(reward.value_mad, lang)) : c.remain(remain)}
            </span>
            <span className="club-card__grid">
              {Array.from({ length: CARD_EVERY }, (_, i) => {
                const on = i < filled;
                const isNew = on && i >= filled - fresh;
                const last = i === CARD_EVERY - 1;
                return (
                  <span
                    key={i}
                    className={`club-slot${on ? ' is-on' : ''}${isNew ? ' is-new' : ''}${last ? ' is-gift' : ''}`}
                    style={{ '--i': isNew ? i - (filled - fresh) : 0 } as CSSProperties}
                  >
                    {last ? (
                      <>
                        <GiftIcon />
                        <span className="club-slot__offert">{c.offert}</span>
                      </>
                    ) : (
                      <>
                        <PralineIcon />
                        {on ? (
                          <span className="club-slot__badge">{view.slots[i]}</span>
                        ) : (
                          <span className="club-slot__num">{i + 1}</span>
                        )}
                      </>
                    )}
                  </span>
                );
              })}
            </span>
            <span className="club-card__foot">
              <Barcode code={card?.card_token || 'hedonia'} />
              <span className="club-card__track">
                <span style={{ width: `${(filled / CARD_EVERY) * 100}%` }} />
              </span>
            </span>
          </span>
        </button>
      </div>

      {card ? (
        <div className="club__after">
          {reward || view.pending > 0 ? (
            <dl className="club__rows">
              {reward ? (
                <div>
                  <dt>{c.gift}</dt>
                  <dd>{c.rewardHint}</dd>
                </div>
              ) : null}
              {view.pending > 0 ? (
                <div>
                  <dt>{c.pendingLabel}</dt>
                  <dd>{c.pending(view.pending)}</dd>
                </div>
              ) : null}
            </dl>
          ) : null}
          <button type="button" className="club__link" onClick={() => setFlipped((f) => !f)}>
            {flipped ? c.show : c.stamps}
          </button>
        </div>
      ) : booting ? null : (
        <form className="club__form" onSubmit={(e) => void onOpen(e)} noValidate>
          <input
            className="club__input"
            type="text"
            name="name"
            autoComplete="name"
            placeholder={c.name}
            aria-label={c.name}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <PhoneInput
            international
            defaultCountry="MA"
            countryCallingCodeEditable={false}
            value={phone}
            onChange={setPhone}
            className="club__phone"
            numberInputProps={{ name: 'phone', autoComplete: 'tel', 'aria-label': c.phone }}
          />
          {error ? <p className="club__error">{error}</p> : null}
          <button type="submit" className="club__link" disabled={busy}>
            {busy ? c.opening : c.open}
          </button>
        </form>
      )}

      {booting ? null : (
        <ul className="club__how">
          {c.how.map((step) => (
            <li key={step.icon}>
              <HowIcon name={step.icon} />
              <span>{step.text}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
