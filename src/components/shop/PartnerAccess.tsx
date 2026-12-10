import { useEffect, useId, useRef, useState, type FormEvent, type MouseEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { Lang } from '../../i18n/locale';
import { partnerLogin, partnerSessionValid, submitPartnerRequest } from '../../lib/partnerAccess';
import '../../styles/partner.css';

type View = 'login' | 'request' | 'sent';

const COPY = {
  fr: {
    title: 'Espace partenaires',
    lead: 'Réservé aux entreprises partenaires.',
    email: 'Email',
    password: 'Mot de passe',
    enter: 'Entrer',
    checking: '…',
    ask: 'Devenir partenaire',
    reqTitle: 'Devenir partenaire',
    company: 'Société',
    contact: 'Contact',
    position: 'Fonction',
    phone: 'Téléphone',
    ice: 'ICE',
    send: 'Envoyer',
    sending: '…',
    back: 'Déjà partenaire',
    sentTitle: 'Merci',
    sentLead: 'Nous revenons vers vous.',
    close: 'Fermer',
    show: 'Afficher le mot de passe',
    hide: 'Masquer le mot de passe',
    errEmail: 'Email invalide.',
    errCreds: 'Identifiants incorrects.',
    errOffline: 'Service momentanément indisponible.',
    errIce: "L'ICE comporte 15 chiffres.",
    errPhone: 'Numéro de téléphone invalide.',
    errField: 'Merci de compléter tous les champs.',
  },
  en: {
    title: 'Partner area',
    lead: 'Reserved for corporate partners.',
    email: 'Email',
    password: 'Password',
    enter: 'Enter',
    checking: '…',
    ask: 'Become a partner',
    reqTitle: 'Become a partner',
    company: 'Company',
    contact: 'Contact',
    position: 'Position',
    phone: 'Phone',
    ice: 'ICE',
    send: 'Send',
    sending: '…',
    back: 'Already a partner',
    sentTitle: 'Thank you',
    sentLead: 'We will be in touch.',
    close: 'Close',
    show: 'Show password',
    hide: 'Hide password',
    errEmail: 'Invalid email.',
    errCreds: 'Incorrect credentials.',
    errOffline: 'Service temporarily unavailable.',
    errIce: 'The ICE has 15 digits.',
    errPhone: 'Invalid phone number.',
    errField: 'Please fill in every field.',
  },
} as const;

type DialogProps = {
  lang: Lang;
  target: string;
  onClose: () => void;
  opaque?: boolean;
};

function PartnerDialog({ lang, target, onClose, opaque }: DialogProps) {
  const t = COPY[lang === 'en' ? 'en' : 'fr'];
  const titleId = useId();
  const [view, setView] = useState<View>('login');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [showPass, setShowPass] = useState(false);
  const firstRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  useEffect(() => {
    setErr(null);
    firstRef.current?.focus();
  }, [view]);

  const onLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get('email') || '').trim();
    const password = String(f.get('password') || '');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return setErr(t.errEmail);
    if (!password) return setErr(t.errField);
    setBusy(true);
    setErr(null);
    try {
      await partnerLogin(email, password);
      window.location.href = target;
    } catch (x) {
      setErr((x as Error).message === 'invalid_credentials' ? t.errCreds : t.errOffline);
      setBusy(false);
    }
  };

  const onRequest = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) || '').trim();
    const payload = {
      company: v('company'),
      contact_name: v('contact_name'),
      position: v('position'),
      phone: v('phone'),
      ice: v('ice').replace(/\s/g, ''),
    };
    if (Object.values(payload).some((x) => x.length < 2)) return setErr(t.errField);
    if (!/^\d{15}$/.test(payload.ice)) return setErr(t.errIce);
    setBusy(true);
    setErr(null);
    try {
      await submitPartnerRequest({ ...payload, lang, source: target });
      setView('sent');
    } catch (x) {
      const m = (x as Error).message;
      setErr(m === 'invalid_ice' ? t.errIce : m === 'invalid_phone' ? t.errPhone : m.startsWith('invalid_') ? t.errField : t.errOffline);
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <div className={`partner${opaque ? ' partner--opaque' : ''}`} role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <section className="partner__panel" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <button type="button" className="partner__close" aria-label={t.close} onClick={onClose}>
          ×
        </button>
        <img className="partner__logo" src="/images/hedonia-lockup.svg" alt="Hédonia" />

        {view === 'login' ? (
          <>
            <h2 id={titleId} className="partner__title">{t.title}</h2>
            <p className="partner__lead">{t.lead}</p>
            <form className="partner__form" onSubmit={onLogin} noValidate>
              <label className="partner__field">
                <span>{t.email}</span>
                <input ref={firstRef} name="email" type="email" autoComplete="username" required />
              </label>
              <label className="partner__field">
                <span>{t.password}</span>
                <span className="partner__pass">
                  <input name="password" type={showPass ? 'text' : 'password'} autoComplete="current-password" required />
                  <button
                    type="button"
                    className="partner__eye"
                    aria-label={showPass ? t.hide : t.show}
                    aria-pressed={showPass}
                    onClick={() => setShowPass((s) => !s)}
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
                      <circle cx="12" cy="12" r="2.8" />
                      {showPass ? null : <path d="M4 20 20 4" />}
                    </svg>
                  </button>
                </span>
              </label>
              {err ? <p className="partner__err" role="alert">{err}</p> : null}
              <button type="submit" className="partner__submit" disabled={busy}>
                {busy ? t.checking : t.enter}
              </button>
            </form>
            <p className="partner__switch">
              <button type="button" onClick={() => setView('request')}>{t.ask}</button>
            </p>
          </>
        ) : null}

        {view === 'request' ? (
          <>
            <h2 id={titleId} className="partner__title">{t.reqTitle}</h2>
            <form className="partner__form partner__form--grid" onSubmit={onRequest} noValidate>
              <label className="partner__field partner__field--wide">
                <span>{t.company}</span>
                <input ref={firstRef} name="company" autoComplete="organization" required />
              </label>
              <label className="partner__field">
                <span>{t.contact}</span>
                <input name="contact_name" autoComplete="name" required />
              </label>
              <label className="partner__field">
                <span>{t.position}</span>
                <input name="position" autoComplete="organization-title" required />
              </label>
              <label className="partner__field">
                <span>{t.phone}</span>
                <input name="phone" type="tel" autoComplete="tel" required />
              </label>
              <label className="partner__field">
                <span>{t.ice}</span>
                <input name="ice" inputMode="numeric" maxLength={18} required />
              </label>
              {err ? <p className="partner__err partner__field--wide" role="alert">{err}</p> : null}
              <button type="submit" className="partner__submit partner__field--wide" disabled={busy}>
                {busy ? t.sending : t.send}
              </button>
            </form>
            <p className="partner__switch">
              <button type="button" onClick={() => setView('login')}>{t.back}</button>
            </p>
          </>
        ) : null}

        {view === 'sent' ? (
          <>
            <h2 id={titleId} className="partner__title">{t.sentTitle}</h2>
            <p className="partner__lead">{t.sentLead}</p>
            <button type="button" className="partner__submit" onClick={onClose}>
              {t.close}
            </button>
          </>
        ) : null}
      </section>
    </div>,
    document.body,
  );
}

type LinkProps = {
  href: string;
  className?: string;
  lang?: Lang;
  children: ReactNode;
};

export function PartnerLink({ href, className, lang = 'fr', children }: LinkProps) {
  const [open, setOpen] = useState(false);

  const onClick = async (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    if (await partnerSessionValid()) {
      window.location.href = href;
      return;
    }
    setOpen(true);
  };

  return (
    <>
      <a className={className} href={href} onClick={onClick} aria-haspopup="dialog">
        {children}
      </a>
      {open ? <PartnerDialog lang={lang} target={href} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

export default function PartnerGuard({ lang = 'fr' }: { lang?: Lang }) {
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    let live = true;
    partnerSessionValid().then((ok) => live && setLocked(!ok));
    return () => {
      live = false;
    };
  }, []);

  if (!locked) return null;
  const leave = () => {
    if (document.referrer && new URL(document.referrer).origin === location.origin) history.back();
    else location.href = '/';
  };
  return (
    <PartnerDialog
      lang={lang}
      target={typeof location !== 'undefined' ? location.pathname + location.search : '/studio-3d'}
      onClose={leave}
      opaque
    />
  );
}
