import { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { cartCount, useCartStore } from '../../store/cartStore';
import { useCurrencyStore, useMoney } from '../../store/currencyStore';
import { CURRENCIES, type Currency } from '../../lib/currency';
import { topbarCopy, ui } from '../../i18n/copy';
import { localePath, type Lang } from '../../i18n/locale';
import { HOUSE_BRANDS, brandPath } from '../../lib/brands';
import { readClubJoined } from '../../lib/loyalty';
import { policyLinks } from '../../lib/policies';
import type { SearchItem } from '../../lib/searchIndex';
import { AuthProvider } from '../../lib/auth/AuthProvider';
import CartDrawer from './CartDrawer';
import { PartnerLink } from './PartnerAccess';
import { STUDIO_PUBLIC } from '../../lib/studioBoxes';
import { SHOP_ONLINE } from '../../lib/shop';

const ClubAside = lazy(() => import('./ClubAside'));
const StoriesPip = lazy(() => import('../stories/StoriesPip'));

type Props = {
  lang: Lang;
  frHref: string;
  enHref: string;
  esHref: string;
  homeHref: string;
};

function SiteChromeInner({ lang, frHref, enHref, esHref, homeHref }: Props) {
  const count = useCartStore((s) => cartCount(s.lines));
  const setOpen = useCartStore((s) => s.setOpen);
  const currency = useCurrencyStore((s) => s.currency);
  const setCurrency = useCurrencyStore((s) => s.setCurrency);
  const loadRates = useCurrencyStore((s) => s.loadRates);
  const money = useMoney(lang);
  const t = ui(lang);
  const bar = topbarCopy(lang);
  const [finding, setFinding] = useState(false);
  const [q, setQ] = useState('');
  const [promo, setPromo] = useState(0);
  const [helpOpen, setHelpOpen] = useState(false);
  const [clubOpen, setClubOpen] = useState(false);
  const [clubJoined, setClubJoined] = useState(false);

  useEffect(() => {
    setClubJoined(readClubJoined());
  }, [clubOpen]);

  useEffect(() => {
    void loadRates();
  }, [loadRates]);

  const [products, setProducts] = useState<SearchItem[]>([]);
  useEffect(() => {
    if (!finding || products.length) return;
    void import('../../lib/searchIndex').then((m) => setProducts(m.SEARCH_INDEX));
  }, [finding, products.length]);
  const hits = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (needle.length < 2) return [];
    return products
      .filter((p) => `${p.name} ${p.ref || ''}`.toLowerCase().includes(needle))
      .slice(0, 8);
  }, [products, q]);
  const houseHref = localePath(lang, '/maison');
  const promos = useMemo(() => {
    if (!clubJoined) return bar.promos;
    return bar.promos.filter((p) => p.action !== 'club');
  }, [bar.promos, clubJoined]);

  useEffect(() => {
    setPromo(0);
  }, [promos.length]);

  useEffect(() => {
    if (promos.length < 2) return;
    const id = window.setInterval(() => {
      setPromo((i) => (i + 1) % promos.length);
    }, 5200);
    return () => window.clearInterval(id);
  }, [promos.length]);

  useEffect(() => {
    const close = () => setHelpOpen(false);
    window.addEventListener('scroll', close, { passive: true });
    return () => window.removeEventListener('scroll', close);
  }, []);

  useEffect(() => {
    if (!helpOpen) return;
    const onDown = (e: PointerEvent) => {
      if (!(e.target as Element | null)?.closest?.('.site-topbar__help')) setHelpOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setHelpOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [helpOpen]);

  return (
    <>
      <div className="site-chrome">
        <div className="site-topbar">
          <div className="site-topbar__side site-topbar__side--left" />

          {(() => {
            const line = promos[promo] || bar.promos[0];
            if (line.action === 'club' && !clubJoined) {
              return (
                <button
                  type="button"
                  className="site-topbar__promo site-topbar__promo--btn"
                  aria-live="polite"
                  aria-haspopup="dialog"
                  aria-expanded={clubOpen}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setHelpOpen(false);
                    setClubOpen(true);
                  }}
                >
                  {line.text}
                </button>
              );
            }
            if (line.href) {
              const href = line.href.startsWith('#')
                ? `${localePath(lang, '/')}${line.href}`
                : localePath(lang, line.href);
              return (
                <a
                  className="site-topbar__promo site-topbar__promo--link"
                  href={href}
                  aria-live="polite"
                >
                  {line.text}
                </a>
              );
            }
            return (
              <p className="site-topbar__promo" aria-live="polite">
                {line.text}
              </p>
            );
          })()}

          <div className="site-topbar__side site-topbar__side--right">
            <div className="site-topbar__menu site-topbar__help">
              <button
                type="button"
                className="site-topbar__link site-topbar__btn"
                aria-expanded={helpOpen}
                onClick={() => {
                  setHelpOpen((v) => !v);
                }}
              >
                <svg className="site-topbar__burger" viewBox="0 0 16 12" aria-hidden="true">
                  <path d="M0 1h16M0 6h16M0 11h16" />
                </svg>
                {bar.help}
              </button>
              {helpOpen ? (
                <div className="site-topbar__panel">
                  <div className="site-topbar__group" role="group" aria-label={bar.brands}>
                    <span className="site-topbar__fx-label">{bar.brands}</span>
                    {HOUSE_BRANDS.map((b) => (
                      <a key={b.id} href={brandPath(b.id, lang)}>
                        {b.name}
                      </a>
                    ))}
                  </div>
                  <div className="site-topbar__group">
                    <a href={houseHref}>{bar.helpHouse}</a>
                    <a href="tel:+212522208496">{bar.helpPhone}</a>
                  </div>
                  <div className="site-topbar__group">
                    <PartnerLink href="/equipe" lang={lang}>
                      {bar.login}
                    </PartnerLink>
                    {STUDIO_PUBLIC ? (
                      <a className="site-topbar__studio" href="/studio-3d">
                        {bar.studio}
                        <span className="site-topbar__new">New</span>
                      </a>
                    ) : null}
                    <a className="site-topbar__studio" href={localePath(lang, '/club')}>
                      {ui(lang).clubTeaser}
                      <span className="site-topbar__new">New</span>
                    </a>
                  </div>
                  <div className="site-topbar__group">
                    {policyLinks(lang).map((p) => (
                      <a key={p.id} href={localePath(lang, p.path)}>
                        {p.nav}
                      </a>
                    ))}
                  </div>
                  <div className="site-topbar__fx" role="group" aria-label={bar.currency}>
                    <span className="site-topbar__fx-label">{bar.currency}</span>
                    <div className="site-topbar__fx-row">
                      {CURRENCIES.map((code) => (
                        <button
                          key={code}
                          type="button"
                          className={`site-topbar__fx-btn${currency === code ? ' is-on' : ''}`}
                          aria-pressed={currency === code}
                          onClick={() => setCurrency(code as Currency)}
                        >
                          {code}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
            <span className="site-topbar__sep site-topbar__help" aria-hidden="true" />
            <nav className="site-topbar__langs" aria-label={bar.countryLang}>
              <a
                href={frHref}
                hrefLang="fr-MA"
                className="site-topbar__lang"
                aria-label="Français — Maroc"
                aria-current={lang === 'fr' ? 'page' : undefined}
              >
                <span className="site-topbar__flag site-topbar__flag--fr" aria-hidden="true" />
              </a>
              <a
                href={enHref}
                hrefLang="en"
                className="site-topbar__lang"
                aria-label="English — Morocco"
                aria-current={lang === 'en' ? 'page' : undefined}
              >
                <span className="site-topbar__flag site-topbar__flag--en" aria-hidden="true" />
              </a>
              <a
                href={esHref}
                hrefLang="es"
                className="site-topbar__lang"
                aria-label="Español — Marruecos"
                aria-current={lang === 'es' ? 'page' : undefined}
              >
                <span className="site-topbar__flag site-topbar__flag--es" aria-hidden="true" />
              </a>
            </nav>
          </div>
        </div>

        <header className="site-header">
          <a className="site-header__brand" href={homeHref}>
            <img
              src="/images/hedonia-lockup.svg?v=4"
              alt="Hédonia"
              width="649"
              height="196"
            />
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
            {SHOP_ONLINE ? (
              <button
                type="button"
                className="site-header__icon site-header__cart"
                onClick={() => setOpen(true)}
                aria-label={`${t.cart}, ${count}`}
              >
                <img src="/PANIEROPTION2.svg" alt="" aria-hidden="true" width="17" height="19" />
                {count > 0 ? <span>{count}</span> : null}
              </button>
            ) : null}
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
                        {p.price_min_mad != null ? <span>{money(p.price_min_mad)}</span> : null}
                      </a>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : null}
        </header>
      </div>
      {SHOP_ONLINE ? <CartDrawer lang={lang} /> : null}
      <Suspense fallback={null}>
        <StoriesPip lang={lang} />
      </Suspense>
      {clubOpen ? (
        <Suspense fallback={null}>
          <ClubAside lang={lang} open={clubOpen} onClose={() => setClubOpen(false)} />
        </Suspense>
      ) : null}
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
