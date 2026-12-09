import { useEffect, useMemo, useState } from 'react';
import { cartCount, useCartStore } from '../../store/cartStore';
import { topbarCopy, ui } from '../../i18n/copy';
import { localePath, type Lang } from '../../i18n/locale';
import { formatPrice } from '../../lib/catalog';
import { allProducts } from '../../lib/seo';
import { AuthProvider } from '../../lib/auth/AuthProvider';
import CartDrawer from './CartDrawer';

type Props = {
  lang: Lang;
  frHref: string;
  enHref: string;
  homeHref: string;
};

function SiteChromeInner({ lang, frHref, enHref, homeHref }: Props) {
  const count = useCartStore((s) => cartCount(s.lines));
  const setOpen = useCartStore((s) => s.setOpen);
  const t = ui(lang);
  const bar = topbarCopy(lang);
  const [finding, setFinding] = useState(false);
  const [q, setQ] = useState('');
  const [promo, setPromo] = useState(0);
  const [helpOpen, setHelpOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const products = useMemo(() => allProducts(), []);
  const hits = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (needle.length < 2) return [];
    return products
      .filter((p) => `${p.name} ${p.ref || ''}`.toLowerCase().includes(needle))
      .slice(0, 8);
  }, [products, q]);
  const houseHref = localePath(lang, '/maison');
  const giftsHref = localePath(lang, '/idees-cadeaux');

  useEffect(() => {
    if (bar.promos.length < 2) return;
    const id = window.setInterval(() => {
      setPromo((i) => (i + 1) % bar.promos.length);
    }, 5200);
    return () => window.clearInterval(id);
  }, [bar.promos.length]);

  useEffect(() => {
    const close = () => {
      setHelpOpen(false);
      setLangOpen(false);
    };
    window.addEventListener('scroll', close, { passive: true });
    return () => window.removeEventListener('scroll', close);
  }, []);

  return (
    <>
      <div className="site-chrome">
        <div className="site-topbar">
          <div className="site-topbar__side site-topbar__side--left">
            <a className="site-topbar__link" href="#catalogue">
              <span className="site-topbar__a11y" aria-hidden="true" />
              {bar.accessibility}
            </a>
            <span className="site-topbar__sep" aria-hidden="true" />
            <a className="site-topbar__link" href={giftsHref}>
              {bar.businessGifts}
            </a>
          </div>

          <p className="site-topbar__promo" aria-live="polite">
            {bar.promos[promo]}
          </p>

          <div className="site-topbar__side site-topbar__side--right">
            <div className="site-topbar__menu">
              <button
                type="button"
                className="site-topbar__link site-topbar__btn"
                aria-expanded={helpOpen}
                onClick={() => {
                  setHelpOpen((v) => !v);
                  setLangOpen(false);
                }}
              >
                {bar.help}
                <span className="site-topbar__chev" aria-hidden="true" />
              </button>
              {helpOpen ? (
                <div className="site-topbar__panel">
                  <a href={houseHref}>{bar.helpHouse}</a>
                  <a href="tel:+212522208496">{bar.helpPhone}</a>
                </div>
              ) : null}
            </div>
            <span className="site-topbar__sep" aria-hidden="true" />
            <div className="site-topbar__menu">
              <button
                type="button"
                className="site-topbar__link site-topbar__btn"
                aria-expanded={langOpen}
                onClick={() => {
                  setLangOpen((v) => !v);
                  setHelpOpen(false);
                }}
              >
                <span className="site-topbar__flag" aria-hidden="true" />
                {bar.countryLang}
                <span className="site-topbar__chev" aria-hidden="true" />
              </button>
              {langOpen ? (
                <div className="site-topbar__panel" role="listbox" aria-label={bar.countryLang}>
                  <a href={frHref} hrefLang="fr-MA" aria-current={lang === 'fr' ? 'page' : undefined}>
                    Maroc — FR
                  </a>
                  <a href={enHref} hrefLang="en" aria-current={lang === 'en' ? 'page' : undefined}>
                    Morocco — EN
                  </a>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        <header className="site-header">
          <a className="site-header__logo" href={homeHref}>
            <img src="/images/hedonia-Logo.png" alt="Hédonia" width="160" height="98" />
          </a>
          <div className="site-header__tools">
            <button
              type="button"
              className="site-header__icon"
              aria-label={t.search}
              aria-expanded={finding}
              onClick={() => setFinding((v) => !v)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="11" cy="11" r="6" />
                <path d="M16 16l4 4" />
              </svg>
            </button>
            <a className="site-header__icon" href={houseHref} aria-label={t.house}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 21s6-5.2 6-10a6 6 0 1 0-12 0c0 4.8 6 10 6 10z" />
                <circle cx="12" cy="11" r="2" />
              </svg>
            </a>
            <button
              type="button"
              className="site-header__icon site-header__cart"
              onClick={() => setOpen(true)}
              aria-label={`${t.cart}, ${count}`}
            >
              <img src="/PANIEROPTION2.svg" alt="" aria-hidden="true" width="17" height="19" />
              {count > 0 ? <span>{count}</span> : null}
            </button>
          </div>
          {finding ? (
            <div className="site-header__find">
              <input
                type="search"
                value={q}
                placeholder={t.find}
                aria-label={t.find}
                autoFocus
                onChange={(e) => setQ(e.target.value)}
              />
              {hits.length ? (
                <ul>
                  {hits.map((p) => (
                    <li key={p.id}>
                      <a href={localePath(lang, `/produit/${p.id}`)}>
                        <span>{p.name}</span>
                        {p.price_min_mad != null ? <span>{formatPrice(p.price_min_mad, lang)}</span> : null}
                      </a>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}
        </header>
      </div>
      <CartDrawer lang={lang} />
    </>
  );
}

export default function SiteChrome(props: Props) {
  return (
    <AuthProvider>
      <SiteChromeInner {...props} />
    </AuthProvider>
  );
}
