import { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { catalogueAnchor } from '../../lib/catalogueAnchor';

gsap.registerPlugin(useGSAP, ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

type Props = {
  scrollerSelector?: string;
  contentSelector?: string;
  deps?: unknown;
};

/**
 * Lenis + sticky CSS + scrub triptyque.
 * Retour PDP : ancre native `#p-…` / `#fam-…` via lenis.scrollTo(hash).
 */
export default function ProductScrollMotion({
  scrollerSelector = '.boutique__scroll',
  contentSelector = '.boutique__scroll-inner',
  deps,
}: Props) {
  const lenisRef = useRef<Lenis | null>(null);

  useGSAP(
    (_ctx, contextSafe) => {
      let revealIo: IntersectionObserver | null = null;
      let onGridReady: (() => void) | null = null;
      const scroller = document.querySelector<HTMLElement>(scrollerSelector);
      const content = document.querySelector<HTMLElement>(contentSelector) || scroller;
      if (!scroller || !content) return;

      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const mobile = window.matchMedia('(max-width: 900px)').matches;
      const anchor = catalogueAnchor();
      /* Molette sur le cover/stage (colonne gauche) aussi — sinon UX « il faut repasser à droite ». */
      const eventsTarget =
        scroller.closest<HTMLElement>('#catalogue, .boutique') || scroller;

      const lenis = new Lenis({
        wrapper: scroller,
        content,
        eventsTarget,
        /* Lerp un peu plus ferme = molette 2026, moins « flottante ». */
        lerp: reduce ? 1 : 0.12,
        smoothWheel: !reduce,
        syncTouch: false,
        wheelMultiplier: 1,
        touchMultiplier: 1.1,
        anchors: true,
      });
      lenisRef.current = lenis;
      (window as Window & { __hedoniaLenis?: Lenis }).__hedoniaLenis = lenis;

      /* Ancre : seulement si limit catalogue (sinon clamp runway ~700). */
      const goAnchor = () => {
        const target = catalogueAnchor();
        if (!target) return;
        document.documentElement.dataset.anchor = '';
        lenis.resize();
        if (lenis.limit < 2000) return;
        const el = document.getElementById(target.slice(1));
        if (el) lenis.scrollTo(el.offsetTop, { immediate: true });
        else lenis.scrollTo(target, { immediate: true });
      };
      if (anchor) {
        requestAnimationFrame(() => {
          goAnchor();
          requestAnimationFrame(goAnchor);
        });
      }

      ScrollTrigger.scrollerProxy(scroller, {
        scrollTop(value) {
          if (arguments.length) lenis.scrollTo(value as number, { immediate: true });
          return lenis.scroll;
        },
        getBoundingClientRect() {
          return { top: 0, left: 0, width: window.innerWidth, height: window.innerHeight };
        },
      });

      lenis.on('scroll', ScrollTrigger.update);
      const ticker = (time: number) => lenis.raf(time * 1000);
      gsap.ticker.add(ticker);
      gsap.ticker.lagSmoothing(0);

      const resync = () => {
        ScrollTrigger.refresh();
        lenis.resize();
        if (catalogueAnchor()) goAnchor();
      };
      window.addEventListener('boutique:scroll-resync', resync);

      const triptych = document.querySelector<HTMLElement>('.front-triptych');
      const runway = triptych?.querySelector<HTMLElement>('.front-triptych__runway');
      /* Brand : CSS seul via .boutique.is-opening — pas de flag body / MO / opacity GSAP. */
      const heroBrand = triptych?.querySelector<HTMLElement>('.front-triptych__brand');
      const headerBrand = document.querySelector<HTMLElement>('.site-header__brand');
      gsap.set([heroBrand, headerBrand].filter(Boolean), { clearProps: 'opacity,pointerEvents' });
      document.body.classList.remove('is-brand-docked');

      /* Triptyque scrub — paths natifs séparés (mobile ≠ desktop). */
      if (triptych && runway && !reduce) {
        const center = triptych.querySelector<HTMLElement>('.front-triptych__cell--center');
        const track = triptych.querySelector<HTMLElement>('.front-triptych__track');
        const discover = triptych.querySelector<HTMLElement>('.front-triptych__discover');
        const sides = gsap.utils
          .toArray<HTMLElement>('.front-triptych__cell')
          .filter((c) => !c.classList.contains('front-triptych__cell--center'));

        if (!anchor) {
          const intro = gsap.timeline({ defaults: { ease: 'power3.out' } });
          if (mobile) {
            intro.from('.front-triptych__cell', { y: 12, opacity: 0, duration: 0.85, stagger: 0.08 }, 0);
          } else {
            intro.from('.front-triptych__cell', { y: 18, opacity: 0, duration: 1, stagger: 0.08 }, 0);
          }
          if (heroBrand) intro.from(heroBrand, { y: 10, duration: 0.85 }, 0.28);
        }

        if (mobile) {
          /* ——— MOBILE ONLY ——— */
          const expand = gsap.timeline({
            scrollTrigger: {
              trigger: runway,
              scroller,
              start: 'top top',
              end: () => `+=${Math.round(window.innerHeight * 1.25)}`,
              scrub: 0.9,
              invalidateOnRefresh: true,
              onUpdate: (self) => {
                triptych.classList.toggle('is-open', self.progress > 0.1);
                triptych.classList.toggle('is-handoff', self.progress > 0.72);
              },
            },
          });
          if (center) {
            expand.fromTo(center, { flexGrow: 1, flexBasis: '42%' }, { flexGrow: 2.35, flexBasis: '58%', ease: 'none', duration: 0.55 }, 0);
            expand.to(center, { flexGrow: 3.2, flexBasis: '100%', ease: 'none', duration: 0.45 }, 0.55);
          }
          sides.forEach((side) => {
            expand.fromTo(side, { flexGrow: 1, flexBasis: '18%', opacity: 1 }, { flexGrow: 0.45, flexBasis: '10%', opacity: 0.55, ease: 'none', duration: 0.55 }, 0);
            expand.to(side, { flexGrow: 0.08, flexBasis: '0%', opacity: 0, ease: 'none', duration: 0.45 }, 0.55);
          });
          if (track) {
            const sticky = track.parentElement as HTMLElement;
            const vh = () => sticky.clientHeight || window.innerHeight;
            const startTop = () =>
              discover ? Math.round(discover.offsetTop + discover.offsetHeight + 14) : Math.round(vh() * 0.2);
            const bottomPad = () => Math.max(16, vh() * 0.025);
            const startH = () => Math.max(220, Math.round(vh() - startTop() - bottomPad()));
            const midH = () => Math.round(vh() * 0.86);
            /* Logo + discover partent AVANT que le track monte : jamais de chevauchement. */
            const fadeBrand = [heroBrand, discover].filter(Boolean);
            if (fadeBrand.length) expand.to(fadeBrand, { opacity: 0, y: -10, duration: 0.1, ease: 'none' }, 0);
            expand.fromTo(
              track,
              { height: startH, top: startTop, yPercent: 0, left: '0.85rem', right: '0.85rem' },
              { height: midH, top: () => Math.round((vh() - midH()) / 2), yPercent: 0, left: '0.35rem', right: '0.35rem', ease: 'none', duration: 0.45 },
              0.1,
            );
            expand.to(
              track,
              { height: () => window.innerHeight, top: 0, yPercent: 0, left: 0, right: 0, ease: 'none', duration: 0.45 },
              0.55,
            );
            expand.to('.front-triptych__copy', { opacity: 0, duration: 0.35, ease: 'none' }, 0.4);
          }
        } else {
          /* ——— DESKTOP ONLY ——— */
          const expand = gsap.timeline({
            scrollTrigger: {
              trigger: runway,
              scroller,
              start: 'top top',
              end: () => `+=${Math.round(window.innerHeight * 0.55)}`,
              scrub: 0.55,
              onUpdate: (self) => {
                triptych.classList.toggle('is-open', self.progress > 0.1);
                triptych.classList.toggle('is-handoff', self.progress > 0.62);
              },
            },
          });
          if (center) {
            expand.fromTo(center, { flexGrow: 1, flexBasis: '28%' }, { flexGrow: 2.35, flexBasis: '46%', ease: 'none', duration: 0.7 }, 0);
            expand.to(center, { flexGrow: 3.2, flexBasis: '78%', ease: 'none', duration: 0.3 }, 0.7);
          }
          sides.forEach((side) => {
            expand.fromTo(side, { flexGrow: 1, flexBasis: '28%', opacity: 1 }, { flexGrow: 0.45, flexBasis: '22%', opacity: 0.55, ease: 'none', duration: 0.7 }, 0);
            expand.to(side, { flexGrow: 0.08, flexBasis: '0%', opacity: 0, ease: 'none', duration: 0.3 }, 0.7);
          });
        }
      }

      /* Grille produits : apparition douce 1×, + parallax léger sur la 2e image des paires.
         Anime l'img (les .product__visual portent déjà des transforms de bleed). */
      if (!reduce) {
        const drift = mobile ? 18 : 32;
        const parallax: ScrollTrigger[] = [];
        /* Grille display:none pendant l'ouverture → recalcul des seuls triggers parallax au handoff. */
        onGridReady = () => parallax.forEach((st) => st.refresh());
        window.addEventListener('boutique:grid-ready', onGridReady);
        const second = new Set<HTMLImageElement>();
        gsap.utils.toArray<HTMLElement>('.boutique__grid .product', content).forEach((card) => {
          const imgs = card.querySelectorAll<HTMLImageElement>('.product__visual img');
          if (imgs.length < 2) return;
          const img = imgs[1];
          second.add(img);
          const tween = gsap.fromTo(
            img,
            { y: drift },
            {
              y: -drift,
              ease: 'none',
              scrollTrigger: { trigger: card, scroller, start: 'top bottom', end: 'bottom top', scrub: 0.6 },
            },
          );
          if (tween.scrollTrigger) parallax.push(tween.scrollTrigger);
        });

        /* IO plutôt que ScrollTrigger : sections display:none pendant l'ouverture → pas de faux onEnter. */
        const vh = window.innerHeight;
        const hidden = gsap.utils
          .toArray<HTMLImageElement>('.boutique__grid .product__visual img', content)
          .filter((img) => {
            const r = img.getBoundingClientRect();
            return r.height === 0 || r.top > vh;
          });
        hidden.forEach((img) => gsap.set(img, second.has(img) ? { opacity: 0 } : { opacity: 0, y: 22 }));
        const reveal = contextSafe!((img: HTMLImageElement, i: number) =>
          gsap.to(img, {
            opacity: 1,
            ...(second.has(img) ? {} : { y: 0 }),
            duration: 1.1,
            delay: i * 0.08,
            ease: 'power3.out',
          }),
        );
        revealIo = new IntersectionObserver(
          (entries) => {
            entries
              .filter((e) => e.isIntersecting)
              .forEach((e, i) => {
                revealIo?.unobserve(e.target);
                reveal(e.target as HTMLImageElement, i);
              });
          },
          { rootMargin: '0px 0px -6% 0px' },
        );
        hidden.forEach((img) => revealIo?.observe(img));
      }

      ScrollTrigger.refresh();
      if (anchor) goAnchor();

      return () => {
        revealIo?.disconnect();
        if (onGridReady) window.removeEventListener('boutique:grid-ready', onGridReady);
        window.removeEventListener('boutique:scroll-resync', resync);
        document.body.classList.remove('is-brand-docked');
        const w = window as Window & { __hedoniaLenis?: Lenis };
        if (w.__hedoniaLenis === lenis) delete w.__hedoniaLenis;
        gsap.ticker.remove(ticker);
        lenis.destroy();
        lenisRef.current = null;
      };
    },
    { dependencies: [deps], revertOnUpdate: true },
  );

  return null;
}
