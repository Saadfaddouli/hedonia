import { useEffect, useMemo, useRef, type CSSProperties, type MouseEvent } from 'react';
import { SHOP_ONLINE } from '../../lib/shop';
import { pinProductAnchor } from '../../lib/catalogueAnchor';
import { plusOne } from '../../lib/plusOne';
import type { HedoniaProduct, PricePackage } from '../../lib/catalog';
import { packageLabel, productShots } from '../../lib/catalog';
import { mediaUrl } from '../../lib/media';
import { useMoney } from '../../store/currencyStore';
import { imageAlt, ui } from '../../i18n/copy';
import { localePath, type Lang } from '../../i18n/locale';
import { useCartStore } from '../../store/cartStore';
import { useAddFeedback } from '../../hooks/useAddFeedback';
import ProductShot from './ProductShot';

function isProductPixel(r: number, g: number, b: number, a: number) {
  if (a < 24) return false;
  const dr = r - 244;
  const dg = g - 236;
  const db = b - 225;
  return dr * dr + dg * dg + db * db > 26 * 26;
}

type ShotPlan = { classes: string[]; props: [string, string][] };

const SHOT_CLASSES = [
  'is-full',
  'is-strip',
  'is-crop',
  'is-crop-l',
  'is-crop-r',
  'is-crop-t',
  'is-crop-b',
  'is-bleed-l',
  'is-bleed-r',
  'is-bleed-t',
  'is-bleed-b',
];
const SHOT_PROPS = ['--gap-l', '--gap-r', '--gap-t', '--gap-b', '--band', '--focus', '--aspect'];
const shotPlans = new Map<string, ShotPlan | null>();
let shotCanvas: HTMLCanvasElement | null = null;

/** Corde longue = le sujet est tranché net, pas un bord naturel. */
function placeShot(img: HTMLImageElement) {
  if (!img.naturalWidth) return;
  const key = img.currentSrc || img.src;
  let plan = shotPlans.get(key);
  if (plan === undefined) {
    plan = measureShot(img);
    shotPlans.set(key, plan);
  }
  if (!plan) return;
  const target = (img.closest('.product__visual') as HTMLElement | null) || img;
  target.classList.remove(...SHOT_CLASSES);
  for (const prop of SHOT_PROPS) target.style.removeProperty(prop);
  target.classList.add(...plan.classes);
  for (const [prop, value] of plan.props) target.style.setProperty(prop, value);
}

function measureShot(img: HTMLImageElement): ShotPlan | null {
  const sample = 160;
  shotCanvas ||= document.createElement('canvas');
  shotCanvas.width = sample;
  shotCanvas.height = sample;
  const ctx = shotCanvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  let data: Uint8ClampedArray;
  try {
    ctx.clearRect(0, 0, sample, sample);
    ctx.drawImage(img, 0, 0, sample, sample);
    data = ctx.getImageData(0, 0, sample, sample).data;
  } catch {
    return null;
  }
  const col = new Array<number>(sample).fill(0);
  const row = new Array<number>(sample).fill(0);
  for (let y = 0; y < sample; y++) {
    for (let x = 0; x < sample; x++) {
      const i = (y * sample + x) * 4;
      if (!isProductPixel(data[i], data[i + 1], data[i + 2], data[i + 3])) continue;
      col[x]++;
      row[y]++;
    }
  }
  const first = (arr: number[]) => arr.findIndex((v) => v > 0);
  const last = (arr: number[]) => {
    for (let i = arr.length - 1; i >= 0; i--) if (arr[i] > 0) return i;
    return -1;
  };
  const fl = first(col);
  const fr = last(col);
  const ft = first(row);
  const fb = last(row);
  if (fr < 0) return { classes: [], props: [] };
  const spanX = fr - fl + 1;
  const spanY = fb - ft + 1;
  const band = spanY / sample;
  const sideCut = col[fl] / spanY >= 0.32 && col[fr] / spanY >= 0.32;
  if (spanX / sample >= 0.7 && band <= 0.55 && sideCut) {
    return {
      classes: ['is-strip'],
      props: [
        ['--gap-t', (ft / sample).toFixed(3)],
        ['--gap-b', ((sample - 1 - fb) / sample).toFixed(3)],
        ['--band', band.toFixed(3)],
        ['--focus', ((ft + fb) / 2 / sample).toFixed(3)],
        ['--aspect', (img.naturalWidth / img.naturalHeight).toFixed(4)],
      ],
    };
  }
  const cuts = [
    { side: 'l', chord: col[fl] / spanY, gap: fl / sample },
    { side: 'r', chord: col[fr] / spanY, gap: (sample - 1 - fr) / sample },
    { side: 't', chord: row[ft] / spanX, gap: ft / sample },
    { side: 'b', chord: row[fb] / spanX, gap: (sample - 1 - fb) / sample },
  ].filter((edge) => edge.chord >= 0.32);
  // 0 / 3+ côtés = packshot plein cadre. Bleed magazine = 1–2 tranchants seulement.
  if (!cuts.length || cuts.length >= 3) return { classes: ['is-full'], props: [] };
  return {
    classes: cuts.map((edge) => `is-bleed-${edge.side}`),
    props: cuts.map((edge) => [`--gap-${edge.side}`, edge.gap.toFixed(3)] as [string, string]),
  };
}

function Plus() {
  return (
    <svg className="product__plus" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 3.25v17.5M3.25 12h17.5" />
    </svg>
  );
}

function Check() {
  return (
    <svg className="product__check" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="none" stroke="currentColor" strokeWidth="1.8" d="M5 12.5 9.5 17 19 7.5" />
    </svg>
  );
}

type Props = {
  product: HedoniaProduct;
  mates?: HedoniaProduct[];
  row?: 'full' | 'half';
  flip?: boolean;
  lang?: Lang;
};

const FORMAT_RANK = ['SMALL', 'MEDIUM', 'LARGE', 'X LARGE', 'XLARGE'];

function rankFormat(format: string | null) {
  const i = FORMAT_RANK.indexOf((format || '').toUpperCase());
  return i < 0 ? 99 : i;
}

function isCloseup(src: string) {
  return /-g0\.(png|jpe?g|webp|avif)$/i.test(src);
}

function primaryShot(item: HedoniaProduct) {
  const list = productShots(item);
  return list.find((src) => !isCloseup(src)) || mediaUrl(item.product_image) || list[0];
}

function closeupShot(item: HedoniaProduct) {
  return productShots(item).find(isCloseup);
}

function badgeLabel(item: HedoniaProduct, lang: Lang) {
  const badges = item.badges || [];
  return badges.map((badge) => ({
    label: lang === 'fr' ? badge.label : badge.label_en || badge.label,
    tone: badge.tone || 'light',
  }));
}

export default function ProductCard({ product, mates = [], row = 'full', flip = false, lang = 'fr' }: Props) {
  const rootRef = useRef<HTMLElement>(null);
  const addProduct = useCartStore((s) => s.addProduct);
  const { phase, flashKey, run } = useAddFeedback();
  const t = ui(lang);
  const packages = product.packages || [];
  const selected = packages[0];

  function onAdd(key: string, item: HedoniaProduct, pkg: PricePackage) {
    run(key, () => addProduct(item, pkg, 1, { openCart: false }));
  }

  function onCardClick(event: MouseEvent<HTMLElement>) {
    const target = event.target as HTMLElement;
    if (target.closest('a, button')) return;
    if (!target.closest('.product__head, .product__levels, .product__price, .product__meta')) return;
    if (window.getSelection()?.toString()) return;
    const scope = target.closest('.product__quote') || rootRef.current;
    const link =
      scope?.querySelector<HTMLAnchorElement>('a[href*="/produit/"]') ||
      rootRef.current?.querySelector<HTMLAnchorElement>('.product__name a');
    const id = link?.getAttribute('href')?.match(/\/produit\/([^/?#]+)/)?.[1];
    if (!link || !id) return;
    pinProductAnchor(id);
    link.click();
  }

  function AddBtn({
    itemKey,
    item,
    pkg,
    label,
  }: {
    itemKey: string;
    item: HedoniaProduct;
    pkg: PricePackage;
    label: string;
  }) {
    const on = flashKey === itemKey && phase !== 'idle';
    if (!SHOP_ONLINE) return null;
    return (
      <button
        type="button"
        className={`product__add${on ? ` is-${phase}` : ''}`}
        aria-label={on ? (phase === 'adding' ? t.addingCart : t.addedCart) : label}
        disabled={phase === 'adding' && flashKey === itemKey}
        onClick={(e) => {
          plusOne(e.currentTarget);
          onAdd(itemKey, item, pkg);
        }}
      >
        {on && phase === 'added' ? <Check /> : <Plus />}
      </button>
    );
  }

  const shots = useMemo(() => {
    const list = productShots(product);
    if (product.id === 'SFT25-OCT-236') {
      return list.filter((src) => !/-g0\.(png|jpe?g)$/i.test(src)).slice(0, 1);
    }
    /* CC2 / CC3 : ouvert (-g0) d’abord (petit), boîte fermée en grand — inverse du défaut. */
    if (product.id === 'CC2' || product.id === 'CC3') {
      const open = list.find(isCloseup);
      const closed = list.find((src) => !isCloseup(src));
      if (open && closed) return [open, closed];
    }
    return list;
  }, [product]);

  const fillHint = useMemo(() => {
    if (product.fill_type === 'epicerie_fine') return t.fillEpicerie;
    if (product.fill_type === 'etui_signature') return t.fillEtui;
    return null;
  }, [product.fill_type, t.fillEpicerie, t.fillEtui]);
  const money = useMoney(lang);
  const addLabel = (name: string, detail: string) =>
    lang === 'en'
      ? `Add ${name}, ${detail}`
      : lang === 'es'
        ? `Añadir ${name}, ${detail}`
        : `Ajouter ${name}, ${detail}`;
  const altFor = (item: HedoniaProduct) => imageAlt(item.name, item.collection, lang);
  const hrefFor = (id: string) => localePath(lang, `/produit/${id}`);
  const dimWord = t.dim;
  const refWord = t.ref;

  const ref = product.ref ? String(product.ref) : '';
  const showRef = ref && !ref.startsWith('NOREF') && !ref.startsWith('ETUI-');
  const dim = product.dimensions ? product.dimensions.replace(/x/gi, '×') : '';
  const pair = shots.length > 1;
  const formats = [product, ...mates].sort((a, b) => rankFormat(a.format) - rankFormat(b.format));
  const sided = formats.length > 1;
  const renderBadges = (item: HedoniaProduct) => {
    const badges = badgeLabel(item, lang);
    if (!badges.length) return null;
    return (
      <span className="product__badges" aria-label={badges.map((b) => b.label).join(', ')}>
        {badges.map((badge) => (
          <span key={`${item.id}-${badge.label}`} className={`product__badge product__badge--${badge.tone}`}>
            {badge.label}
          </span>
        ))}
      </span>
    );
  };

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let cancel = false;
    root.querySelectorAll('img').forEach((node) => {
      const img = node as HTMLImageElement;
      const go = () => {
        if (!cancel) placeShot(img);
      };
      if (typeof img.decode === 'function') img.decode().then(go, go);
      else if (img.complete) go();
      else img.addEventListener('load', go, { once: true });
    });
    return () => {
      cancel = true;
    };
  }, [product.id, sided]);

  if (!selected) return null;

  if (sided) {
    const compose =
      product.name === 'BOX COLLECTION PRIVÉE'
        ? 'open'
        : product.name === 'AMBER BOWLS'
          ? 'columns'
          : 'shared';
    // Folded = 1 vue. Live Edge = diptyque PDF (plein + vide). Autres shared : close-up si utile.
    const end =
      compose === 'shared' && product.name !== 'FOLDED STYLE BOWL'
        ? formats.map(closeupShot).find(Boolean)
        : undefined;
    const hero = primaryShot(formats[0]);
    const diptych = Boolean(end);
    const quoteBlock = (item: HedoniaProduct) => {
      const pkgs = item.packages || [];
      const itemRef = item.ref ? String(item.ref) : '';
      const itemDim = item.dimensions ? item.dimensions.replace(/x/gi, '×') : '';
      const showItemRef = itemRef && !itemRef.startsWith('NOREF') && !itemRef.startsWith('ETUI-');
      return (
        <div className="product__quote" key={item.id} id={item.id === formats[0].id ? undefined : `p-${item.id}`}>
          {compose === 'columns' && primaryShot(item) ? (
            <a className="product__visual product__shot product__hit" href={hrefFor(item.id)} aria-label={item.name}>
              {renderBadges(item)}
              <ProductShot
                src={primaryShot(item)!}
                alt={altFor(item)}
                sizes="(max-width: 900px) 80vw, 36vw"
                onReady={placeShot}
              />
            </a>
          ) : null}
          {item.format ? (
            <a className="product__size" href={hrefFor(item.id)}>
              {item.format}
            </a>
          ) : null}
          {pkgs.length > 1 ? (
            <div className="product__levels">
              {pkgs.map((pkg, i) => (
                <div key={`${pkg.price_level}-${pkg.price_mad}-${i}`} className="product__level">
                  <span>{packageLabel(pkg, lang)}</span>
                  <span>{money(pkg.price_mad)}</span>
                  <AddBtn
                    itemKey={`${item.id}-${pkg.price_level}-${pkg.price_mad}`}
                    item={item}
                    pkg={pkg}
                    label={addLabel(item.name, `${packageLabel(pkg, lang)}, ${money(pkg.price_mad)}`)}
                  />
                </div>
              ))}
            </div>
          ) : pkgs[0] ? (
            <p className="product__price">
              <span>{money(pkgs[0].price_mad)}</span>
              <AddBtn
                itemKey={`${item.id}-${pkgs[0].price_level}-${pkgs[0].price_mad}`}
                item={item}
                pkg={pkgs[0]}
                label={addLabel(item.name, money(pkgs[0].price_mad))}
              />
            </p>
          ) : null}
          {showItemRef || itemDim ? (
            <p className="product__meta">
              {itemDim ? <span>{dimWord} : {itemDim}</span> : null}
              {showItemRef ? <span>{refWord} : {itemRef}</span> : null}
            </p>
          ) : null}
        </div>
      );
    };
    return (
      <article
        ref={rootRef}
        className={`product product--full product--formats${
          compose === 'shared' ? (diptych ? ' product--diptych' : '') : ` product--${compose}`
        }`}
        id={`p-${formats[0].id}`}
        data-n={formats.length}
        onClick={onCardClick}
      >
        {compose === 'open' ? (
          <div className="product__opens">
            {formats.map((item) => {
              const src = closeupShot(item) || primaryShot(item);
              return src ? (
                <a
                  key={item.id}
                  className="product__visual product__shot product__hit"
                  href={hrefFor(item.id)}
                  aria-label={item.name}
                >
                  {renderBadges(item)}
                  <ProductShot src={src} alt={altFor(item)} sizes="(max-width: 900px) 46vw, 40vw" onReady={placeShot} />
                </a>
              ) : null;
            })}
          </div>
        ) : null}
        {compose === 'shared' && diptych && end ? (
          <div className="product__pairshots">
            <a
              className="product__visual product__end product__hit"
              href={hrefFor(formats[0].id)}
              tabIndex={-1}
              aria-hidden="true"
            >
              <ProductShot src={end} alt="" sizes="(max-width: 900px) 46vw, 36vw" onReady={placeShot} />
            </a>
            {hero ? (
              <a
                className="product__visual product__hero product__hit"
                href={hrefFor(formats[0].id)}
                aria-label={formats[0].name}
              >
              {renderBadges(formats[0])}
                <ProductShot
                  src={hero}
                  alt={altFor(formats[0])}
                  sizes="(max-width: 900px) 46vw, 36vw"
                  onReady={placeShot}
                />
              </a>
            ) : null}
          </div>
        ) : null}
        {compose === 'shared' && !diptych && hero ? (
          <a
            className="product__visual product__hero product__hit"
            href={hrefFor(formats[0].id)}
            aria-label={formats[0].name}
          >
            {renderBadges(formats[0])}
            <ProductShot
              src={hero}
              alt={altFor(formats[0])}
              sizes="(max-width: 900px) 80vw, 42vw"
              onReady={placeShot}
            />
          </a>
        ) : null}
        <header className="product__head">
          <h3 className="product__name">
            <a href={hrefFor(formats[0].id)}>{formats[0].name}</a>
          </h3>
        </header>
        <div
          className="product__quotes"
          style={{ '--n': String(formats.length) } as CSSProperties}
        >
          {formats.map(quoteBlock)}
        </div>
      </article>
    );
  }

  return (
    <article
      ref={rootRef}
      className={`product product--${row}${pair ? ' product--pair' : ''}${pair && flip ? ' product--flip' : ''}`}
      id={`p-${product.id}`}
      onClick={onCardClick}
    >
      {shots.map((src, i) => (
        <a
          key={src}
          className="product__visual product__hit"
          href={hrefFor(product.id)}
          aria-label={i === 0 ? product.name : undefined}
          tabIndex={i === 0 ? undefined : -1}
          aria-hidden={i === 0 ? undefined : true}
        >
          {i === 0 ? renderBadges(product) : null}
          <ProductShot
            src={src}
            alt={i === 0 ? altFor(product) : ''}
            sizes="(max-width: 900px) 46vw, 28vw"
            onReady={placeShot}
          />
        </a>
      ))}
      <header className="product__head">
        <h3 className="product__name">
          <a href={hrefFor(product.id)}>{product.name}</a>
          {product.format ? <span className="product__format"> · {product.format}</span> : null}
        </h3>
        {fillHint ? <p className="product__fill">{fillHint}</p> : null}
      </header>

      {packages.length > 1 ? (
        <div className="product__levels">
          {packages.map((pkg, i) => (
            <div key={`${pkg.price_level}-${pkg.price_mad}-${i}`} className="product__level">
              <span>{packageLabel(pkg, lang)}</span>
              <span>{money(pkg.price_mad)}</span>
              <AddBtn
                itemKey={`${product.id}-${pkg.price_level}-${pkg.price_mad}`}
                item={product}
                pkg={pkg}
                label={addLabel(product.name, `${packageLabel(pkg, lang)}, ${money(pkg.price_mad)}`)}
              />
            </div>
          ))}
        </div>
      ) : (
        <p className="product__price">
          <span>{money(selected.price_mad)}</span>
          <AddBtn
            itemKey={`${product.id}-${selected.price_level}-${selected.price_mad}`}
            item={product}
            pkg={selected}
            label={addLabel(product.name, money(selected.price_mad))}
          />
        </p>
      )}

      {pair ? (
        showRef || dim ? (
          <p className="product__meta">
            {dim ? <span>{dimWord} : {dim}</span> : null}
            {showRef ? <span>{refWord} : {ref}</span> : null}
          </p>
        ) : null
      ) : showRef || dim ? (
        <p className="product__meta">{[showRef ? ref : '', dim].filter(Boolean).join('  ·  ')}</p>
      ) : null}

    </article>
  );
}
