import { useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { catalogueAnchor } from '../../lib/catalogueAnchor';

gsap.registerPlugin(useGSAP, ScrollTrigger);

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
    () => {
      const scroller = document.querySelector<HTMLElement>(scrollerSelector);
      const content = document.querySelector<HTMLElement>(contentSelector) || scroller;
      if (!scroller || !content) return;

      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const desktop = window.matchMedia('(min-width: 1024px)').matches;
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

      if (!reduce && !anchor) {
        const intro = gsap.timeline({ defaults: { ease: 'power3.out' } });
        intro.from('.front-triptych__cell', { y: 18, opacity: 0, duration: 1, stagger: 0.08 }, 0);
        intro.from('.front-triptych__brand', { y: 10, opacity: 0, duration: 0.85 }, 0.28);
      }

      if (triptych && runway && desktop && !reduce) {
        const center = triptych.querySelector<HTMLElement>('.front-triptych__cell--center');
        const sides = gsap.utils
          .toArray<HTMLElement>('.front-triptych__cell')
          .filter((c) => !c.classList.contains('front-triptych__cell--center'));

        const expand = gsap.timeline({
          scrollTrigger: {
            trigger: runway,
            scroller,
            start: 'top top',
            end: () => `+=${Math.round(window.innerHeight * 0.55)}`,
            scrub: 0.55,
            onUpdate: (self) => {
              triptych.classList.toggle('is-open', self.progress > 0.12);
              triptych.classList.toggle('is-handoff', self.progress > 0.7);
            },
          },
        });

        if (center) {
          expand.fromTo(center, { flexGrow: 1, flexBasis: '28%' }, { flexGrow: 2.35, flexBasis: '46%', ease: 'none', duration: 0.7 }, 0);
          expand.to(center, { flexGrow: 3.2, flexBasis: '78%', ease: 'none', duration: 0.3 }, 0.7);
        }
        sides.forEach((side) => {
          expand.fromTo(side, { flexGrow: 1, flexBasis: '28%', opacity: 1 }, { flexGrow: 0.72, flexBasis: '22%', opacity: 0.72, ease: 'none', duration: 0.7 }, 0);
          expand.to(side, { flexGrow: 0.08, flexBasis: '0%', opacity: 0, ease: 'none', duration: 0.3 }, 0.7);
        });
      }

      ScrollTrigger.refresh();
      if (anchor) goAnchor();

      return () => {
        window.removeEventListener('boutique:scroll-resync', resync);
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
