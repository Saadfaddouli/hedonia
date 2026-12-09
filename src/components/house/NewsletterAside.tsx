import { useEffect, useState } from 'react';
import type { Lang } from '../../i18n/locale';
import { mediaUrl } from '../../lib/media';
import { subscribeNewsletter } from '../../lib/subscribeNewsletter';

const STORAGE_KEY = 'hedonia-newsletter-aside-v1';

type Props = {
  lang?: Lang;
};

export default function NewsletterAside({ lang = 'fr' }: Props) {
  const en = lang === 'en';
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [privacyOpen, setPrivacyOpen] = useState(false);

  useEffect(() => {
    try {
      if (window.localStorage.getItem(STORAGE_KEY) === '1') return;
    } catch {
      /* ignore */
    }
    const t = window.setTimeout(() => setOpen(true), 900);
    return () => window.clearTimeout(t);
  }, []);

  function dismiss() {
    setOpen(false);
    try {
      window.localStorage.setItem(STORAGE_KEY, '1');
    } catch {
      /* ignore */
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!consent) {
      setError(en ? 'Please accept the privacy notice.' : 'Merci d’accepter la notice de confidentialité.');
      return;
    }
    setBusy(true);
    try {
      await subscribeNewsletter({
        email,
        lang,
        source: 'maison',
        consent: true,
      });
      setDone(true);
      try {
        window.localStorage.setItem(STORAGE_KEY, '1');
      } catch {
        /* ignore */
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (/invalid_email/i.test(msg)) {
        setError(en ? 'Enter a valid email.' : 'Indiquez un e-mail valide.');
      } else if (/consent/i.test(msg)) {
        setError(en ? 'Please accept the privacy notice.' : 'Merci d’accepter la notice de confidentialité.');
      } else {
        setError(en ? 'Could not subscribe right now.' : 'Inscription impossible pour le moment.');
      }
    } finally {
      setBusy(false);
    }
  }

  if (!open) return null;

  return (
    <aside className="nl-aside" aria-label={en ? 'Newsletter' : 'Newsletter'}>
      <button type="button" className="nl-aside__close" aria-label={en ? 'Close' : 'Fermer'} onClick={dismiss}>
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
        <p className="nl-aside__eyebrow">{en ? 'The house' : 'La maison'}</p>
        <h2 className="nl-aside__title">
          {en ? 'Subscribe and receive a delicious gift' : 'Inscrivez-vous et recevez un délicieux cadeau'}
        </h2>

        {done ? (
          <p className="nl-aside__done">
            {en
              ? 'Thank you — you are on the Hédonia list.'
              : 'Merci — vous êtes sur la liste Hédonia.'}
          </p>
        ) : (
          <form className="nl-aside__form" onSubmit={onSubmit} noValidate>
            <p className="nl-aside__hint">
              {en ? '* Required fields' : '* Champs obligatoires'}
            </p>
            <label className="nl-aside__label" htmlFor="nl-email">
              {en ? 'Your email *' : 'Renseignez un e-mail *'}
            </label>
            <input
              id="nl-email"
              className="nl-aside__input"
              type="email"
              name="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={en ? 'Enter your email address' : 'Entrez votre adresse e-mail'}
            />
            <p className="nl-aside__format">
              {en
                ? 'Format: name@domain.com — e.g. john.doe@gmail.com'
                : 'Format : nomprenom@domaine.com — ex. john.doe@gmail.com'}
            </p>

            <label className="nl-aside__consent">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
                required
              />
              <span>
                {en
                  ? '* I have read the privacy policy and agree that my email is used to receive the Hédonia newsletter.'
                  : '* J’accepte et je reconnais avoir lu la politique de protection de la vie privée et être informé(e) que mon adresse de messagerie est utilisée pour recevoir la newsletter d’Hédonia.'}
              </span>
            </label>

            <button
              type="button"
              className="nl-aside__more"
              aria-expanded={privacyOpen}
              onClick={() => setPrivacyOpen((v) => !v)}
            >
              {en ? 'Learn more about data use' : 'En savoir plus sur l’utilisation des données'}
            </button>
            {privacyOpen ? (
              <p className="nl-aside__privacy">
                {en
                  ? 'We store your email to send news from the house. No sale of data. You can unsubscribe at any time. Resend delivery comes in a later step.'
                  : 'Nous conservons votre e-mail pour vous envoyer les nouvelles de la maison. Pas de revente. Désinscription possible à tout moment. L’envoi via Resend vient en étape suivante.'}
              </p>
            ) : null}

            {error ? <p className="nl-aside__error">{error}</p> : null}

            <button type="submit" className="nl-aside__submit" disabled={busy}>
              {busy
                ? en
                  ? 'Sending…'
                  : 'Envoi…'
                : en
                  ? 'I subscribe'
                  : 'Je m’inscris'}
            </button>
          </form>
        )}
      </div>
    </aside>
  );
}
