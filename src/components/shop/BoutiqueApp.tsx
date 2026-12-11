import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { CollectionGroup, HedoniaProduct } from '../../lib/catalog';
import {
  OPENING_ID,
  groupByCollection,
  productRowSpans,
  productShots,
} from '../../lib/catalog';
import {
  catalogueAnchor,
  clearCatalogueAnchor,
  isBrandAnchor,
  pinProductAnchor,
} from '../../lib/catalogueAnchor';
import { plateFor, ui } from '../../i18n/copy';
import type { Lang } from '../../i18n/locale';
import CatalogueServicesMatrix from './CatalogueServicesMatrix';
import { SHEET_SIZES_FULL, sheetImage } from '../../lib/sheets';
import OpeningFront from './OpeningFront';
import ProductCard from './ProductCard';
import ProductScrollMotion from './ProductScrollMotion';

type Props = {
  initialProducts: HedoniaProduct[];
  lang?: Lang;
};

function plateBody(text: string) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith('**') ? <strong key={i}>{part.slice(2, -2)}</strong> : <span key={i}>{part}</span>,
  );
}

const FamilySection = memo(function FamilySection({
  group,
  index,
  lang,
  onOpenIndex,
}: {
  group: CollectionGroup;
  index: number;
  lang: Lang;
  onOpenIndex: () => void;
}) {
  const plate = plateFor(group.id, lang);
  const runs: HedoniaProduct[][] = [];
  for (const p of group.products) {
    const prev = runs[runs.length - 1];
    if (prev && p.name && prev[0].name === p.name) prev.push(p);
    else runs.push([p]);
  }
  const singles = runs.filter((run) => run.length === 1).map((run) => run[0]);
  const singleSpans = productRowSpans(singles);
  let singleN = 0;
  let pairN = 0;

  return (
    <section id={`fam-${group.id}`} className="boutique__section" data-fam={group.id}>
      <div className="boutique__veil">
        <button type="button" className="boutique__veil-label" onClick={onOpenIndex}>
          <span>{String(index).padStart(2, '0')}</span>
          {plate?.nav || group.label}
        </button>
      </div>
      <div className="boutique__chapter">
        {plate ? (
          <header
            className={`plate${plate.tone === 'red' ? ' plate--red' : ''}`}
            aria-labelledby={`fam-title-${group.id}`}
          >
            <h2
              id={`fam-title-${group.id}`}
              className={`plate__title${plate.titleFace === 'sans' ? ' plate__title--sans' : ''}`}
            >
              {plate.lines.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </h2>
            {plate.sub ? (
              <p
                className={`plate__sub${
                  plate.subFace === 'rye'
                    ? ' plate__sub--rye'
                    : plate.subFace === 'italic'
                      ? ' plate__sub--italic'
                      : ''
                }`}
              >
                {plate.sub}
              </p>
            ) : null}
            <p className="plate__body">{plateBody(plate.body)}</p>
            {plate.note ? <p className="plate__note">{plate.note}</p> : null}
          </header>
        ) : (
          <h2 className="sr-only" id={`fam-title-${group.id}`}>
            {group.label}
          </h2>
        )}
        <div className="boutique__grid">
          {runs.map((run) => {
            if (run.length > 1) {
              return (
                <ProductCard
                  key={run[0].id}
                  product={run[0]}
                  mates={run.slice(1)}
                  row="full"
                  lang={lang}
                />
              );
            }
            const p = run[0];
            const duo = productShots(p).length > 1;
            const flip = duo ? pairN++ % 2 === 1 : false;
            const span = singleSpans[singleN++] || 'full';
            return <ProductCard key={p.id} product={p} row={span} flip={flip} lang={lang} />;
          })}
        </div>
      </div>
    </section>
  );
});

export default function BoutiqueApp({ initialProducts, lang = 'fr' }: Props) {
  const products = initialProducts;
  const groups: CollectionGroup[] = useMemo(() => groupByCollection(products), [products]);
  const [active, setActive] = useState<string>(OPENING_ID);
  const [indexOpen, setIndexOpen] = useState(false);
  const [openingLive, setOpeningLive] = useState(true);
  const openingLiveRef = useRef(true);
  const reopenGuardRef = useRef(0);
  const activeIdRef = useRef<string>(OPENING_ID);
  const anchorLockRef = useRef(false);
  const [coverSrc, setCoverSrc] = useState<string | null>(null);
  const [coverLabel, setCoverLabel] = useState('');
  const [coverSwap, setCoverSwap] = useState(false);
  const t = ui(lang);
  const openIndex = useCallback(() => setIndexOpen(true), []);
  const activeIndex = Math.max(0, groups.findIndex((g) => g.id === active));
  const activeGroup = groups[activeIndex];
  const activePlate =
    activeGroup && active !== OPENING_ID ? plateFor(activeGroup.id, lang) : undefined;
  /* Ouverture = stage OFF (desktop + mobile). Catalogue = cover stage. */
  const stageOff = openingLive;

  const giftGroups = useMemo(() => groups.filter((g) => g.id !== 'epicerie-fine'), [groups]);
  const epicerieGroup = useMemo(() => groups.find((g) => g.id === 'epicerie-fine'), [groups]);

  useEffect(() => {
    if (!groups.length) return;
    if (active === OPENING_ID) return;
    const ok = groups.some((g) => g.id === active);
    if (!ok) setActive(OPENING_ID);
  }, [groups, active]);

  /* Ancre `#p-…` / `#fam-…` / `#brand-…`. Brand = rouvrir l’ouverture puis scroller. */
  useLayoutEffect(() => {
    const go = (a: string) => {
      const anchorId = a.slice(1);
      const brand = isBrandAnchor(a);
      anchorLockRef.current = true;
      if (brand) {
        delete document.documentElement.dataset.anchor;
        openingLiveRef.current = true;
        activeIdRef.current = OPENING_ID;
        flushSync(() => {
          setOpeningLive(true);
          setActive(OPENING_ID);
        });
      } else {
        document.documentElement.dataset.anchor = '';
        openingLiveRef.current = false;
        setOpeningLive(false);
      }

      let tries = 0;
      const tick = window.setInterval(() => {
        tries += 1;
        const lenis = (
          window as Window & {
            __hedoniaLenis?: {
              scroll: number;
              limit: number;
              resize: () => void;
              scrollTo: (t: string | number, o?: { immediate?: boolean }) => void;
            };
          }
        ).__hedoniaLenis;
        const el = document.getElementById(anchorId);
        const front = document.querySelector<HTMLElement>('.boutique__section--front');
        const frontOn = !front || getComputedStyle(front).display !== 'none';
        if (!el || !lenis) return;
        if (brand && !frontOn && tries < 40) return;
        lenis.resize();
        if (!brand && lenis.limit < 2000) return;
        const y = el.offsetTop;
        lenis.scrollTo(y, { immediate: true });
        if (Math.abs(lenis.scroll - y) < 160 || tries > 45) {
          window.clearInterval(tick);
          anchorLockRef.current = false;
          clearCatalogueAnchor();
          window.dispatchEvent(new CustomEvent('boutique:scroll-resync'));
        }
      }, 50);
      const stop = window.setTimeout(() => {
        window.clearInterval(tick);
        const lenis = (
          window as Window & {
            __hedoniaLenis?: {
              resize: () => void;
              scrollTo: (t: number, o?: { immediate?: boolean }) => void;
            };
          }
        ).__hedoniaLenis;
        const el = document.getElementById(anchorId);
        if (lenis && el) {
          lenis.resize();
          lenis.scrollTo(el.offsetTop, { immediate: true });
        }
        anchorLockRef.current = false;
        clearCatalogueAnchor();
      }, 2800);
      return () => {
        window.clearInterval(tick);
        window.clearTimeout(stop);
      };
    };

    const a0 = catalogueAnchor();
    let cancel = a0 ? go(a0) : undefined;

    const onHash = () => {
      const h = location.hash;
      if (!/^#(p-|fam-|brand-)/.test(h)) return;
      cancel?.();
      cancel = go(h);
    };
    window.addEventListener('hashchange', onHash);
    return () => {
      cancel?.();
      window.removeEventListener('hashchange', onHash);
    };
  }, []);

  /* Avant PDP : crochet natif `#p-id` sur l’entrée History (retour = ancre). */
  useEffect(() => {
    const root = document.querySelector<HTMLElement>('.boutique__scroll');
    if (!root) return;
    const onPointerDown = (event: Event) => {
      const link = (event.target as Element | null)?.closest?.('a[href*="/produit/"]');
      if (!link) return;
      const href = link.getAttribute('href') || '';
      const id = href.match(/\/produit\/([^/?#]+)/)?.[1];
      if (id) pinProductAnchor(id);
    };
    root.addEventListener('pointerdown', onPointerDown, true);
    return () => root.removeEventListener('pointerdown', onPointerDown, true);
  }, []);

  useEffect(() => {
    const root = document.querySelector<HTMLElement>('.boutique__scroll');
    const ouverture = document.getElementById(`fam-${OPENING_ID}`);
    if (!root || !ouverture) return;

    type LenisApi = {
      scroll: number;
      limit: number;
      resize: () => void;
      scrollTo: (v: number, o?: { immediate?: boolean; duration?: number }) => void;
      on: (e: string, cb: () => void) => void;
      off: (e: string, cb: () => void) => void;
    };
    const getLenis = () =>
      (window as Window & { __hedoniaLenis?: LenisApi }).__hedoniaLenis;

    const scrollY = () => getLenis()?.scroll ?? root.scrollTop;

    const setActiveSafe = (id: string) => {
      if (activeIdRef.current === id) return;
      activeIdRef.current = id;
      setActive(id);
    };

    const sync = () => {
      const rootTop = root.getBoundingClientRect().top;
      const rootH = root.clientHeight;

      if (anchorLockRef.current) {
        const a = catalogueAnchor();
        const el = a ? document.getElementById(a.slice(1)) : null;
        const r = el?.getBoundingClientRect();
        if (r && r.top < window.innerHeight - 40 && r.bottom > 80) {
          anchorLockRef.current = false;
          clearCatalogueAnchor();
        }
        return;
      }

      /* Handoff ouverture → catalogue : fin scrub → land y=0. */
      if (openingLiveRef.current) {
        /* Garde post scroll-back : ignore 1 handoff pendant que le pinTail se pose. */
        if (performance.now() < reopenGuardRef.current) {
          setActiveSafe(OPENING_ID);
          return;
        }
        /*
         * Fin d’ouverture = bas de TOUT le front (triptyque + pages marques PDF),
         * pas seulement le runway triptyque — sinon Valrhona/Lakrids/Dream disparaissent.
         */
        const front = root.querySelector<HTMLElement>('#fam-ouverture .front') || ouverture;
        const stillOpen = front.getBoundingClientRect().bottom > rootTop + rootH + 2;
        if (stillOpen) {
          setActiveSafe(OPENING_ID);
          return;
        }
        openingLiveRef.current = false;
        const firstId = giftGroups[0]?.id;
        if (firstId) setActiveSafe(firstId);
        flushSync(() => setOpeningLive(false));
        /* Front hors flux : sans pin, Lenis garde y≈runway → plate + CC1 déjà hors écran. */
        /* Mobile : la cover plein écran = même image que le triptyque → atterrir sur le chapitre. */
        const landY = () => {
          if (!firstId || !window.matchMedia('(max-width: 900px)').matches) return 0;
          const chapter = root.querySelector<HTMLElement>(`#fam-${firstId} .boutique__chapter`);
          if (!chapter) return 0;
          const header = document.querySelector<HTMLElement>('.site-header');
          const chrome = header ? Math.max(0, header.getBoundingClientRect().bottom) : 0;
          const y = chapter.getBoundingClientRect().top - root.getBoundingClientRect().top + root.scrollTop;
          return Math.max(0, Math.round(y - chrome));
        };
        const pinHead = () => {
          const l = getLenis();
          l?.resize();
          const y = landY();
          l?.scrollTo(y, { immediate: true });
          root.scrollTop = y;
        };
        pinHead();
        requestAnimationFrame(() => {
          pinHead();
          window.dispatchEvent(new CustomEvent('boutique:grid-ready'));
        });
        return;
      }

      /* Mobile : la fenêtre ::before montre la cover fixe dès l’entrée de la section par le bas. */
      if (window.matchMedia('(max-width: 900px)').matches) {
        let entered: string | null = null;
        for (const section of root.querySelectorAll<HTMLElement>('.boutique__section[data-fam]')) {
          const id = section.getAttribute('data-fam');
          if (!id || id === OPENING_ID) continue;
          if (section.getBoundingClientRect().top < rootTop + rootH - 1) entered = id;
          else break;
        }
        if (entered) setActiveSafe(entered);
        return;
      }

      const bandTop = rootTop + rootH * 0.1;
      const bandBottom = rootTop + rootH * 0.45;
      let best: { id: string; dist: number } | null = null;
      for (const section of root.querySelectorAll<HTMLElement>('.boutique__section[data-fam]')) {
        const id = section.getAttribute('data-fam');
        if (!id || id === OPENING_ID) continue;
        const rect = section.getBoundingClientRect();
        if (rect.bottom <= bandTop || rect.top >= bandBottom) continue;
        const mid = (rect.top + Math.min(rect.bottom, bandBottom)) / 2;
        const dist = Math.abs(mid - (bandTop + bandBottom) / 2);
        if (!best || dist < best.dist) best = { id, dist };
      }
      if (best) setActiveSafe(best.id);
    };

    /*
     * Haut catalogue + molette haut → réouvre l’ouverture près de la FIN de runway.
     * - y=0 → molette haut morte
     * - y=limit exact → sync handoff immédiat + 2e pin → jump fin catalogue
     * → limit - marge : stillOpen reste true, scrub-back possible.
     * flushSync : DOM is-opening avant resize/limit.
     */
    const onWheel = (e: WheelEvent) => {
      if (openingLiveRef.current || scrollY() > 4 || e.deltaY >= 0) return;
      openingLiveRef.current = true;
      reopenGuardRef.current = performance.now() + 220;
      activeIdRef.current = OPENING_ID;
      flushSync(() => {
        setOpeningLive(true);
        setActive(OPENING_ID);
      });
      const pinTail = () => {
        if (!openingLiveRef.current) return;
        const lenis = getLenis();
        lenis?.resize();
        /* Desktop : Services restent dans le flux sous le front → viser le bas du front, pas limit. */
        const front = root.querySelector<HTMLElement>('#fam-ouverture .front') || ouverture;
        const frontBottom =
          front.getBoundingClientRect().bottom - root.getBoundingClientRect().top + scrollY();
        const end = Math.max(
          0,
          Math.min((lenis?.limit ?? 0) - 64, frontBottom - root.clientHeight - 64),
        );
        lenis?.scrollTo(end, { immediate: true });
        root.scrollTop = end;
      };
      pinTail();
      requestAnimationFrame(pinTail);
    };

    sync();
    const wheelHost = root.closest<HTMLElement>('.boutique') || root;
    wheelHost.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('resize', sync);

    let lenis: LenisApi | null = null;
    const onRootScroll = () => {
      if (lenis) return; /* Lenis mène — pas de double sync. */
      sync();
    };
    root.addEventListener('scroll', onRootScroll, { passive: true });

    const tryLenis = () => {
      const next = getLenis() ?? null;
      if (!next || next === lenis) return;
      lenis?.off('scroll', sync);
      next.on('scroll', sync);
      lenis = next;
      sync();
    };
    tryLenis();
    const lenisReady = window.setTimeout(tryLenis, 120);

    return () => {
      window.clearTimeout(lenisReady);
      lenis?.off('scroll', sync);
      root.removeEventListener('scroll', onRootScroll);
      wheelHost.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', sync);
    };
  }, [giftGroups]);

  function onSelectFamily(id: string) {
    setIndexOpen(false);
    const root = document.querySelector<HTMLElement>('.boutique__scroll');
    const lenis = (
      window as Window & {
        __hedoniaLenis?: {
          resize: () => void;
          scrollTo: (v: number, o?: { immediate?: boolean; duration?: number }) => void;
        };
      }
    ).__hedoniaLenis;
    const go = (top: number) => {
      lenis?.resize();
      if (lenis) lenis.scrollTo(top, { duration: 1.05 });
      else if (root) root.scrollTop = top;
    };
    if (id === OPENING_ID) {
      openingLiveRef.current = true;
      activeIdRef.current = OPENING_ID;
      setOpeningLive(true);
      setActive(OPENING_ID);
      requestAnimationFrame(() => go(0));
      return;
    }
    openingLiveRef.current = false;
    activeIdRef.current = id;
    setOpeningLive(false);
    setActive(id);
    requestAnimationFrame(() => {
      const el = document.getElementById(`fam-${id}`);
      if (el) go(el.offsetTop);
    });
  }

  const stageCover = activeGroup?.cover
    ? {
        id: activeGroup.id,
        src: activeGroup.cover,
        label: activePlate?.nav || activeGroup.label,
      }
    : null;

  useEffect(() => {
    if (stageOff || !stageCover) {
      setCoverSrc(null);
      setCoverSwap(false);
      return;
    }
    if (!coverSrc) {
      setCoverSrc(stageCover.src);
      setCoverLabel(stageCover.label);
      setCoverSwap(false);
      return;
    }
    if (coverSrc === stageCover.src) {
      setCoverLabel(stageCover.label);
      setCoverSwap(false);
      return;
    }
    setCoverSwap(true);
    const t = window.setTimeout(() => {
      setCoverSrc(stageCover.src);
      setCoverLabel(stageCover.label);
      setCoverSwap(false);
    }, 320);
    return () => window.clearTimeout(t);
  }, [stageOff, stageCover?.id, stageCover?.src, stageCover?.label, coverSrc]);

  const stageIndex = activeIndex + 1;

  return (
    <div
      className={`boutique${openingLive ? ' is-opening' : ''}`}
      id="catalogue"
    >
      <aside className="boutique__stage" aria-hidden={indexOpen || stageOff}>
        {!stageOff && coverSrc ? (
          <picture>
            {sheetImage(coverSrc) ? (
              <>
                <source type="image/avif" srcSet={sheetImage(coverSrc)!.avif} sizes={SHEET_SIZES_FULL} />
                <source type="image/webp" srcSet={sheetImage(coverSrc)!.webp} sizes={SHEET_SIZES_FULL} />
              </>
            ) : null}
            <img
              className={`boutique__cover${coverSwap ? ' is-swap' : ''}`}
              src={sheetImage(coverSrc)?.src ?? coverSrc}
              alt={`${coverLabel}, ${lang === 'en' ? 'Hedonia' : 'Hédonia'}`}
              width="1299"
              height="1300"
              decoding="async"
            />
          </picture>
        ) : null}
        {!stageOff && activePlate ? (
          <button type="button" className="boutique__now" onClick={() => setIndexOpen(true)}>
            <span>{String(stageIndex).padStart(2, '0')}</span>
            {activePlate.nav}
          </button>
        ) : null}
      </aside>

      <main className="boutique__scroll">
        <div className="boutique__scroll-inner">
          <ProductScrollMotion deps={`${products.length}`} />

          <section
            id={`fam-${OPENING_ID}`}
            className="boutique__section boutique__section--front"
            data-fam={OPENING_ID}
          >
            <div className="boutique__veil">
              <button type="button" className="boutique__veil-label" onClick={() => setIndexOpen(true)}>
                <span>00</span>
                {t.opening}
              </button>
            </div>
            <OpeningFront
              lang={lang}
              onOpenIndex={() => setIndexOpen(true)}
              onSelectFamily={onSelectFamily}
            />
          </section>

          {giftGroups.map((g, i) => (
            <FamilySection
              key={g.id}
              group={g}
              index={i + 1}
              lang={lang}
              onOpenIndex={openIndex}
            />
          ))}

          {epicerieGroup ? (
            <FamilySection
              key={epicerieGroup.id}
              group={epicerieGroup}
              index={giftGroups.length + 1}
              lang={lang}
              onOpenIndex={openIndex}
            />
          ) : null}

          <CatalogueServicesMatrix lang={lang} />
        </div>
      </main>

      {indexOpen ? (
        <div className="fam-index" role="dialog" aria-label={t.families}>
          <button type="button" className="fam-index__close" onClick={() => setIndexOpen(false)}>
            {t.close}
          </button>
          <nav>
            <button
              type="button"
              className={openingLive ? 'is-on' : ''}
              onClick={() => onSelectFamily(OPENING_ID)}
            >
              <span>00</span>
              {t.opening}
            </button>
            {giftGroups.map((g, i) => (
              <button
                key={g.id}
                type="button"
                className={g.id === active ? 'is-on' : ''}
                onClick={() => onSelectFamily(g.id)}
              >
                <span>{String(i + 1).padStart(2, '0')}</span>
                {plateFor(g.id, lang)?.nav || g.label}
              </button>
            ))}
            {epicerieGroup ? (
              <button
                type="button"
                className={epicerieGroup.id === active ? 'is-on' : ''}
                onClick={() => onSelectFamily(epicerieGroup.id)}
              >
                <span>{String(giftGroups.length + 1).padStart(2, '0')}</span>
                {plateFor(epicerieGroup.id, lang)?.nav || epicerieGroup.label}
              </button>
            ) : null}
          </nav>
        </div>
      ) : null}
    </div>
  );
}
