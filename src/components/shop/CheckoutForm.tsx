import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import PhoneInput, { isValidPhoneNumber, type Value as PhoneValue } from 'react-phone-number-input';
import 'react-phone-number-input/style.css';
import { cartTotalMad, useCartStore, type CartLine } from '../../store/cartStore';
import { useCheckoutMoney } from '../../store/currencyStore';
import { ENTITY, LEGAL } from '../../lib/entity';
import { ui } from '../../i18n/copy';
import Socials from './Socials';
import { localePath, type Lang } from '../../i18n/locale';
import {
  quoteParcel,
  submitOrder,
  uploadPurchaseOrder,
  type Fulfillment,
  type ParcelQuote,
  type Party,
  type PaymentMethod,
} from '../../lib/submitOrder';
import { rememberClubPhone } from '../../lib/loyalty';
import { trackOrder, watchOrder, type TrackedOrder } from '../../lib/orderTrack';
import OrderTracker from './OrderTracker';

const TVA_RATE = 0.2;
const PARCEL_FEE_MAD = 50;
/** ICE Maroc : 15 chiffres. */
const ICE_DIGITS = 15;

type ReceiptView = {
  ref: string;
  totalMad: number;
  phone: string;
  contactName: string;
  lines: CartLine[];
  company: string;
  ice: string;
  address: string;
  party: Party;
  quoteRef: string;
  paymentMethod: PaymentMethod;
  deliveryFee: number;
  deliveryPending: boolean;
  giftTo: string;
  fulfillment: Fulfillment;
};

type GeoSpot = {
  lat: number;
  lng: number;
  label: string;
  km: number;
};

function haversineKm(aLat: number, aLng: number, bLat: number, bLng: number) {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

function onlyDigits(v: string) {
  return v.replace(/\D/g, '');
}

function isIceValid(v: string) {
  return onlyDigits(v).length === ICE_DIGITS;
}

function IconPin() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        d="M12 21s6.5-5.2 6.5-10.2A6.5 6.5 0 0 0 5.5 10.8C5.5 15.8 12 21 12 21z"
      />
      <circle cx="12" cy="10.5" r="2.2" fill="none" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function IconNext() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M5 12h14m-5-5 5 5-5 5"
      />
    </svg>
  );
}

function IconBoutique() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        d="M4 10.5 6.2 5h11.6L20 10.5M5 10.5V19h14v-8.5M9.5 19v-4.5h5V19"
      />
    </svg>
  );
}

function IconCheque() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
      <rect x="3.5" y="6.5" width="17" height="11" rx="1.2" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path fill="none" stroke="currentColor" strokeWidth="1.4" d="M6.5 10.5h7M6.5 13.5h4.5" />
    </svg>
  );
}

function IconWire() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="1.4"
        d="M4 12h12.5M13 8.5 16.5 12 13 15.5M20 7.5v9"
      />
    </svg>
  );
}

function IconCourier() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
      <circle cx="6.5" cy="16.5" r="2.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="17.5" cy="16.5" r="2.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path fill="none" stroke="currentColor" strokeWidth="1.4" d="M9 16.5h6l-2.5-6H9M15 7.5h2.5l2 9" />
    </svg>
  );
}

function IconParcel() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
      <path fill="none" stroke="currentColor" strokeWidth="1.4" d="M4 7.5 12 4l8 3.5v9L12 20l-8-3.5zM4 7.5l8 3.5 8-3.5M12 11v9" />
    </svg>
  );
}

function IconDownload() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 19.5h14"
      />
    </svg>
  );
}

const RECEIVE_ICONS = {
  courier: IconCourier,
  pickup: IconBoutique,
  parcel: IconParcel,
} as const;

const PAY_ICONS = {
  onsite: IconBoutique,
  cheque: IconCheque,
  transfer: IconWire,
} as const;

function payOptions(t: ReturnType<typeof ui>) {
  return [
    ['onsite', t.payOnsite, t.payOnsiteHint],
    ['cheque', t.payCheque, t.payCheque],
    ['transfer', t.payTransfer, t.payTransfer],
  ] as const;
}

function QuoteSheet({
  lang,
  lines,
  total,
  company,
  ice,
  contactName,
  phone,
  address,
  party,
  quoteRef,
  paymentMethod,
  deliveryFee,
  deliveryPending,
  giftTo = '',
  moneyMad,
  moneyTarget,
  fxForeign,
  fxRateLabel,
  t,
  canPdf,
  pdfBusy,
  locked = false,
  onQty,
  onRemove,
  onSavePdf,
}: {
  lang: Lang;
  lines: CartLine[];
  total: number;
  company: string;
  ice: string;
  contactName: string;
  phone: string;
  address: string;
  party: Party;
  quoteRef: string;
  paymentMethod: PaymentMethod;
  deliveryFee: number;
  deliveryPending: boolean;
  giftTo?: string;
  moneyMad: (n: number) => string;
  moneyTarget: (n: number) => string;
  fxForeign: boolean;
  fxRateLabel: string;
  t: ReturnType<typeof ui>;
  canPdf: boolean;
  pdfBusy: boolean;
  locked?: boolean;
  onQty: (lineId: string, qty: number) => void;
  onRemove: (lineId: string) => void;
  onSavePdf: () => void;
}) {
  const now = useMemo(() => new Date(), []);
  const today = useMemo(
    () =>
      new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : lang === 'es' ? 'es-ES' : 'fr-MA', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }).format(now),
    [lang, now],
  );
  const time = useMemo(
    () =>
      new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : lang === 'es' ? 'es-ES' : 'fr-MA', {
        hour: '2-digit',
        minute: '2-digit',
      }).format(now),
    [lang, now],
  );

  const ht = total / (1 + TVA_RATE);
  const tva = total - ht;
  const docLabel = party === 'company' ? t.quoteTitle : t.orderTitle;
  const hasClient = Boolean(
    contactName.trim() ||
      phone.trim() ||
      address.trim() ||
      (party === 'company' && (company.trim() || ice.trim())),
  );

  return (
    <article className="quote-a4" aria-label={docLabel}>
      <header className="quote-a4__head">
        <img className="quote-a4__logo" src="/images/hedonia-Logo.png" alt="Hédonia" width={160} height={98} />
        <div className="quote-a4__meta">
          <p className="quote-a4__k">{docLabel}</p>
          <p className="quote-a4__ref">{quoteRef}</p>
          <p>{today}</p>
          <p className="quote-a4__time">
            {t.quoteTime} {time}
          </p>
        </div>
      </header>

      <div className={`quote-a4__parties${hasClient ? '' : ' is-solo'}`}>
        <div>
          <p className="quote-a4__brand">{ENTITY.name}</p>
          <p>{LEGAL.street}</p>
          <p>{LEGAL.locality}</p>
          {party === 'company' ? (
            <p className="quote-a4__ids">
              ICE {LEGAL.ice} · RC {LEGAL.rc} · IF {LEGAL.if}
            </p>
          ) : null}
        </div>
        {hasClient ? (
          <div>
            <p className="quote-a4__k">{party === 'company' ? t.quoteClient : t.orderContact}</p>
            {party === 'company' && company.trim() ? <p>{company.trim()}</p> : null}
            {party === 'company' && ice.trim() ? <p>ICE {ice.trim()}</p> : null}
            {contactName.trim() ? <p>{contactName.trim()}</p> : null}
            {phone.trim() ? <p>{phone.trim()}</p> : null}
            {address.trim() ? <p>{address.trim()}</p> : null}
            {giftTo.trim() ? (
              <p>
                {t.giftTo} · {giftTo.trim()}
              </p>
            ) : null}
          </div>
        ) : null}
      </div>

      <table className="quote-a4__table">
        <thead>
          <tr>
            <th>{t.quoteItem}</th>
            <th>{t.qty}</th>
            <th>{t.totalTtc}</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((line) => (
            <tr key={line.lineId}>
              <td>
                <strong>{line.label}</strong>
                <span>
                  {line.collection}
                  {line.ref ? ` · ${line.ref}` : ''}
                </span>
              </td>
              <td>
                {locked ? (
                  <span>{line.quantity}</span>
                ) : (
                  <div className="quote-a4__qty">
                    <button
                      type="button"
                      aria-label="−"
                      disabled={line.quantity <= (line.minQty ?? 1)}
                      onClick={() => onQty(line.lineId, line.quantity - 1)}
                    >
                      −
                    </button>
                    <span>{line.quantity}</span>
                    <button
                      type="button"
                      aria-label="+"
                      disabled={line.quantity >= (line.maxQty ?? 99)}
                      onClick={() => onQty(line.lineId, line.quantity + 1)}
                    >
                      +
                    </button>
                    <button
                      type="button"
                      className="quote-a4__x"
                      aria-label={t.remove}
                      onClick={() => onRemove(line.lineId)}
                    >
                      ×
                    </button>
                  </div>
                )}
              </td>
              <td>{moneyMad(line.unitPriceMad * line.quantity)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="quote-a4__sums">
        {deliveryFee > 0 ? (
          <p>
            <span>{t.parcelFee}</span>
            <strong>
              {deliveryPending ? t.parcelFrom.replace('{amount}', moneyMad(deliveryFee)) : moneyMad(deliveryFee)}
            </strong>
          </p>
        ) : null}
        <p>
          <span>{t.amountHt}</span>
          <strong>{moneyMad(ht)}</strong>
        </p>
        <p>
          <span>{t.amountTva}</span>
          <strong>{moneyMad(tva)}</strong>
        </p>
        <p className="quote-a4__total">
          <span>{t.totalTtc}</span>
          <strong>{moneyMad(total)}</strong>
        </p>
        {fxForeign ? (
          <p className="quote-a4__fx">
            <span>{t.fxEquiv.replace('{amount}', moneyTarget(total))}</span>
            <strong>{t.fxRate.replace('{rate}', fxRateLabel)}</strong>
          </p>
        ) : null}
      </div>

      {locked ? (
        <div className="quote-a4__pay" role="radiogroup" aria-label={t.payHow}>
          {payOptions(t).map(([value, full, short]) => {
            const Icon = PAY_ICONS[value];
            return (
              <label
                key={value}
                className={`quote-a4__pay-opt${paymentMethod === value ? ' is-on' : ''}`}
                title={full}
                aria-label={full}
              >
                <input
                  type="radio"
                  name="payment-quote"
                  value={value}
                  checked={paymentMethod === value}
                  disabled
                />
                <Icon />
                <span>{short}</span>
              </label>
            );
          })}
        </div>
      ) : null}

      {paymentMethod === 'transfer' ? (
        <div className="quote-a4__wire">
          <p className="quote-a4__k">{t.payWireTo}</p>
          <p>
            ICE {LEGAL.ice} · RC {LEGAL.rc} · IF {LEGAL.if}
          </p>
          <p>
            {LEGAL.street}, {LEGAL.locality}
          </p>
        </div>
      ) : null}

      <button
        type="button"
        className="quote-a4__pdf"
        disabled={!canPdf || pdfBusy}
        onClick={onSavePdf}
        title={canPdf ? t.savePdf : t.savePdfNeed}
      >
        {pdfBusy ? t.savingPdf : t.savePdf}
      </button>
    </article>
  );
}

export default function CheckoutForm({ lang = 'fr' }: { lang?: Lang }) {
  const lines = useCartStore((s) => s.lines);
  const clear = useCartStore((s) => s.clear);
  const setOpen = useCartStore((s) => s.setOpen);
  const removeLine = useCartStore((s) => s.removeLine);
  const setLineQuantity = useCartStore((s) => s.setLineQuantity);
  const ensureSession = useCartStore((s) => s.ensureSession);
  const sessionId = useCartStore((s) => s.sessionId);
  const t = ui(lang);
  const checkoutMoney = useCheckoutMoney(lang);
  const home = localePath(lang, '/');
  const quoteWrapRef = useRef<HTMLDivElement | null>(null);

  const [ready, setReady] = useState(false);
  const [fulfillment, setFulfillment] = useState<Fulfillment>('courier');
  const [party, setParty] = useState<Party>('person');
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [ice, setIce] = useState('');
  const [phone, setPhone] = useState<PhoneValue | undefined>();
  const [address, setAddress] = useState('');
  const [cardMessage, setCardMessage] = useState('');
  const [gift, setGift] = useState(false);
  const [recipientName, setRecipientName] = useState('');
  const [recipientPhone, setRecipientPhone] = useState<PhoneValue | undefined>();
  const [hidePrices, setHidePrices] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('onsite');
  const [poFile, setPoFile] = useState<File | null>(null);
  const [geo, setGeo] = useState<GeoSpot | null>(null);
  const [geoBusy, setGeoBusy] = useState(false);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<ReceiptView | null>(null);
  const [mobileStep, setMobileStep] = useState<'info' | 'doc'>('info');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [sheetStep, setSheetStep] = useState<'receive' | 'pay'>('receive');
  const [sheetLoading, setSheetLoading] = useState(false);
  const [poDrag, setPoDrag] = useState(false);
  const [trackId, setTrackId] = useState<string | null>(null);
  const [tracked, setTracked] = useState<TrackedOrder | null>(null);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('suivi');
    if (id && /^[0-9a-f-]{36}$/i.test(id)) setTrackId(id);
  }, []);

  useEffect(() => {
    if (!trackId) return;
    void trackOrder(trackId)
      .then(setTracked)
      .catch(() => {
        if (!receipt) setTrackId(null);
      });
    return watchOrder(trackId, setTracked);
  }, [trackId]);

  useEffect(() => {
    setOpen(false);
    const finish = () => setReady(true);
    const unsub = useCartStore.persist.onFinishHydration(finish);
    if (useCartStore.persist.hasHydrated()) finish();
    return unsub;
  }, [setOpen]);

  useEffect(() => {
    if (ready && lines.length) ensureSession();
  }, [ready, lines.length, ensureSession]);

  const [parcel, setParcel] = useState<ParcelQuote | null>(null);

  useEffect(() => {
    if (fulfillment !== 'parcel' || !lines.length) {
      setParcel(null);
      return;
    }
    let alive = true;
    const id = window.setTimeout(() => {
      void quoteParcel(lines).then((q) => {
        if (alive) setParcel(q);
      });
    }, 250);
    return () => {
      alive = false;
      window.clearTimeout(id);
    };
  }, [fulfillment, lines]);

  useEffect(() => {
    if (!sheetOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) setSheetOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sheetOpen, busy]);

  const subtotal = cartTotalMad(lines);
  const deliveryFee = fulfillment === 'parcel' ? (parcel?.fee_mad ?? PARCEL_FEE_MAD) : 0;
  const deliveryPending = fulfillment === 'parcel' && Boolean(parcel?.pending);
  const total = subtotal + deliveryFee;
  const needsPlace = fulfillment !== 'pickup';
  const tel = phone?.trim() || '';
  const canPdf = name.trim().length >= 2 && Boolean(tel) && isValidPhoneNumber(tel);
  const isGift = party === 'person' && gift;
  const iceDigits = onlyDigits(ice);
  const iceSoftInvalid = party === 'company' && iceDigits.length > 0 && iceDigits.length !== ICE_DIGITS;

  const quoteRef = useMemo(() => {
    const id = sessionId || '00000000';
    return `H-${id.replace(/-/g, '').slice(0, 8).toUpperCase()}`;
  }, [sessionId]);

  async function locateMe() {
    if (!navigator.geolocation) {
      setError(t.locFail);
      return;
    }
    setGeoBusy(true);
    setError(null);
    try {
      const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 12000,
        });
      });
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      const km = haversineKm(lat, lng, ENTITY.lat, ENTITY.lng);
      let label = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=17`,
          { headers: { Accept: 'application/json' } },
        );
        if (res.ok) {
          const data = (await res.json()) as {
            display_name?: string;
            address?: { road?: string; suburb?: string; city?: string };
          };
          const bits = [data.address?.road, data.address?.suburb, data.address?.city || 'Casablanca'].filter(
            Boolean,
          );
          if (bits.length) label = bits.join(', ');
          else if (data.display_name) label = data.display_name.split(',').slice(0, 3).join(',').trim();
        }
      } catch {
        /* coords label ok */
      }
      setAddress(label);
      setGeo({ lat, lng, label, km });
    } catch {
      setError(t.locFail);
    } finally {
      setGeoBusy(false);
    }
  }

  function savePdf() {
    if (!canPdf || pdfBusy) return;
    setPdfBusy(true);
    const root = quoteWrapRef.current?.querySelector('.quote-a4');
    if (!root) {
      setPdfBusy(false);
      return;
    }
    document.body.classList.add('is-quote-print');
    const done = () => {
      document.body.classList.remove('is-quote-print');
      setPdfBusy(false);
      window.removeEventListener('afterprint', done);
    };
    window.addEventListener('afterprint', done);
    window.print();
    // fallback si afterprint n’arrive pas
    window.setTimeout(done, 1500);
  }

  function validateContact(): string | null {
    if (party === 'company' && company.trim().length < 2) return t.needCompany;
    if (name.trim().length < 2) return t.needName;
    if (!tel || !isValidPhoneNumber(tel)) return t.needPhone;
    if (isGift) {
      if (recipientName.trim().length < 2) return t.needRecipient;
      if (recipientPhone && !isValidPhoneNumber(recipientPhone)) return t.needRecipientPhone;
    }
    return null;
  }

  function validateReceive(): string | null {
    if (needsPlace && address.trim().length < 4) return t.needAddress;
    return null;
  }

  function validatePay(): string | null {
    if (party === 'company' && iceDigits.length > 0 && !isIceValid(ice)) return t.needIceFormat;
    return null;
  }

  function scrollCheckoutTop() {
    const desk = document.querySelector('.order__desk') as HTMLElement | null;
    if (desk) desk.scrollTo({ top: 0, behavior: 'smooth' });
    else window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openSheet(e?: FormEvent) {
    e?.preventDefault();
    const err = validateContact();
    if (err) {
      setError(err);
      setMobileStep('info');
      return;
    }
    setError(null);
    setSheetStep('receive');
    setSheetOpen(true);
    setSheetLoading(true);
    window.setTimeout(() => setSheetLoading(false), 420);
  }

  function closeSheet() {
    if (busy) return;
    setSheetOpen(false);
    setError(null);
  }

  function nextFromReceive() {
    const err = validateReceive();
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setSheetStep('pay');
  }

  async function onConfirm() {
    if (busy || !lines.length) return;
    setError(null);

    const contactErr = validateContact();
    if (contactErr) {
      setSheetOpen(false);
      setError(contactErr);
      setMobileStep('info');
      return;
    }
    const receiveErr = validateReceive();
    if (receiveErr) {
      setSheetStep('receive');
      setError(receiveErr);
      return;
    }
    const payErr = validatePay();
    if (payErr) {
      setError(payErr);
      return;
    }

    const contactName = name.trim();
    const snapLines = lines.map((l) => ({ ...l }));
    const snapTotal = total;

    setBusy(true);
    try {
      const sid = ensureSession();
      let purchaseOrderPath: string | null = null;
      if (party === 'company' && poFile) {
        purchaseOrderPath = await uploadPurchaseOrder(sid, poFile);
      }

      const useGeo = Boolean(geo && needsPlace);
      const result = await submitOrder({
        sessionId: sid,
        lines: snapLines,
        fulfillment,
        party,
        contactName,
        companyName: party === 'company' ? company.trim() : '',
        ice: party === 'company' && iceDigits ? iceDigits : '',
        wantInvoice: party === 'company',
        phone: tel,
        placeMode: fulfillment === 'pickup' ? 'shop' : useGeo ? 'geo' : 'address',
        addressLine: address.trim(),
        city: 'Casablanca',
        lat: useGeo && geo ? geo.lat : null,
        lng: useGeo && geo ? geo.lng : null,
        placeLabel: useGeo && geo ? geo.label : quoteRef,
        cardMessage: cardMessage.trim(),
        isGift,
        recipientName: isGift ? recipientName.trim() : '',
        recipientPhone: isGift ? recipientPhone || '' : '',
        hidePrices: isGift && hidePrices,
        paymentMethod,
        purchaseOrderPath,
      });

      rememberClubPhone(tel);
      setReceipt({
        ref: result.id,
        totalMad: result.total_mad || snapTotal,
        phone: tel,
        contactName,
        lines: snapLines,
        company: party === 'company' ? company.trim() : '',
        ice: party === 'company' ? iceDigits : '',
        address: address.trim(),
        party,
        quoteRef,
        paymentMethod,
        deliveryFee: Number(result.delivery_fee_mad ?? deliveryFee) || 0,
        deliveryPending: Boolean(result.fee_pending),
        giftTo: isGift ? recipientName.trim() : '',
        fulfillment,
      });
      setTrackId(result.id);
      const url = new URL(window.location.href);
      url.searchParams.set('suivi', result.id);
      window.history.replaceState(null, '', url);
      setSheetOpen(false);
      clear();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.sendFail);
    } finally {
      setBusy(false);
    }
  }

  if (!ready || (trackId && !receipt && !tracked)) return <div className="order order--shell" aria-hidden />;

  if (trackId && (receipt || tracked)) {
    const status = tracked?.status ?? 'received';
    const mode = tracked?.fulfillment ?? receipt?.fulfillment ?? 'pickup';
    const live = tracked?.lines ?? receipt?.lines.map((l) => ({ label: l.label, quantity: l.quantity, removed: false })) ?? [];
    const totalMad = tracked ? Number(tracked.total_mad) : receipt?.totalMad ?? 0;
    return (
      <section className="order order--shell order--done order--checkout">
        <div className="order__checkout order__checkout--wide order__done-wrap">
          <header className="order__done-head">
            <p className="order__done-no">
              {t.orderNo} <b>{tracked?.ref ?? '···'}</b>
            </p>
            <h1>{t.orderDoneShort}</h1>
            {receipt?.phone ? (
              <p className="order__done-call">{t.orderDoneCallShort.replace('{phone}', receipt.phone)}</p>
            ) : null}
          </header>

          <OrderTracker t={t} status={status} fulfillment={mode} />

          <ul className="order__done-lines">
            {live.map((l, i) => (
              <li key={i} className={l.removed ? 'is-off' : undefined}>
                <span>{l.label}</span>
                <em>{l.removed ? t.trackUnavailable : `× ${l.quantity}`}</em>
              </li>
            ))}
            <li className="order__done-total">
              <span>Total TTC</span>
              <b>{checkoutMoney.mad(totalMad)}</b>
            </li>
          </ul>

          <div className="order__done-actions">
            {receipt ? (
              <button type="button" className="order__done-dl" onClick={savePdf} disabled={pdfBusy}>
                <IconDownload /> {pdfBusy ? t.savingPdf : t.quoteTitle}
              </button>
            ) : null}
            <a className="order__back" href={home}>
              {t.catalogue}
            </a>
          </div>

          {receipt ? (
          <div className="order__pay-quote order__done-quote" ref={quoteWrapRef}>
            <QuoteSheet
              lang={lang}
              lines={receipt.lines}
              total={receipt.totalMad}
              company={receipt.company}
              ice={receipt.ice}
              contactName={receipt.contactName}
              phone={receipt.phone}
              address={receipt.address}
              party={receipt.party}
              quoteRef={receipt.quoteRef}
              paymentMethod={receipt.paymentMethod}
              deliveryFee={receipt.deliveryFee}
              deliveryPending={receipt.deliveryPending}
              giftTo={receipt.giftTo}
              moneyMad={checkoutMoney.mad}
              moneyTarget={checkoutMoney.target}
              fxForeign={checkoutMoney.foreign}
              fxRateLabel={checkoutMoney.rateLabel}
              t={t}
              canPdf
              pdfBusy={pdfBusy}
              locked
              onQty={() => undefined}
              onRemove={() => undefined}
              onSavePdf={savePdf}
            />
          </div>
          ) : null}
        </div>
      </section>
    );
  }

  if (!lines.length) {
    return (
      <section className="order order--shell order--empty order--checkout">
        <div className="order__checkout order__checkout--narrow">
          <a className="order__back-link" href={home}>
            ← {t.continueShopping}
          </a>
          <h1>{t.orderTitle}</h1>
          <p className="order__lead">{t.empty}</p>
          <a className="order__back" href={home}>
            {t.catalogue}
          </a>
        </div>
      </section>
    );
  }

  /* staticmap.openstreetmap.de est mort (DNS). Embed OSM officiel, même stack que Nominatim. */
  const mapSrc = geo
    ? (() => {
        const dLng = 0.018;
        const dLat = 0.012;
        const bbox = `${geo.lng - dLng},${geo.lat - dLat},${geo.lng + dLng},${geo.lat + dLat}`;
        return `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${encodeURIComponent(`${geo.lat},${geo.lng}`)}`;
      })()
    : null;
  const kmLabel = geo ? (geo.km < 10 ? geo.km.toFixed(1) : String(Math.round(geo.km))) : '';

  const frHref = localePath('fr', '/commande');
  const enHref = localePath('en', '/commande');
  const esHref = localePath('es', '/commande');

  return (
    <div className="order order--shell order--checkout order--desk" data-step={mobileStep}>
      <div className="order__desk">
        <header className="order__desk-bar">
          <a className="order__desk-logo" href={home} aria-label="Hédonia">
            <img src="/images/hedonia-Logo.png" alt="Hédonia" width="120" height="74" />
          </a>
          <a className="order__back-link order__back-link--desk" href={home}>
            ← {t.continueShopping}
          </a>
          <nav
            className="order__desk-lang"
            aria-label={lang === 'en' ? 'Language' : lang === 'es' ? 'Idioma' : 'Langue'}
          >
            <a href={frHref} hrefLang="fr-MA" aria-current={lang === 'fr' ? 'page' : undefined}>
              FR
            </a>
            <a href={enHref} hrefLang="en" aria-current={lang === 'en' ? 'page' : undefined}>
              EN
            </a>
            <a href={esHref} hrefLang="es" aria-current={lang === 'es' ? 'page' : undefined}>
              ES
            </a>
          </nav>
        </header>

        <div className="order__desk-split">
          <div className="order__pay-quote" ref={quoteWrapRef}>
            <QuoteSheet
              lang={lang}
              lines={lines}
              total={total}
              company={company}
              ice={iceDigits}
              contactName={name}
              phone={tel}
              address={address}
              party={party}
              quoteRef={quoteRef}
              paymentMethod={paymentMethod}
              deliveryFee={deliveryFee}
              deliveryPending={deliveryPending}
              giftTo={isGift ? recipientName : ''}
              moneyMad={checkoutMoney.mad}
              moneyTarget={checkoutMoney.target}
              fxForeign={checkoutMoney.foreign}
              fxRateLabel={checkoutMoney.rateLabel}
              t={t}
              canPdf={canPdf}
              pdfBusy={pdfBusy}
              onQty={setLineQuantity}
              onRemove={removeLine}
              onSavePdf={savePdf}
            />
          </div>

          <form className="order__pay-panel" onSubmit={openSheet} noValidate>
            <div className="order__party" role="radiogroup" aria-label={t.forWhom}>
              {(
                [
                  ['person', t.person],
                  ['company', t.company],
                ] as const
              ).map(([value, label]) => (
                <label key={value} className={`order__party-opt${party === value ? ' is-on' : ''}`}>
                  <input
                    type="radio"
                    name="party"
                    value={value}
                    checked={party === value}
                    onChange={() => {
                      setParty(value);
                      setPaymentMethod(value === 'company' ? 'transfer' : 'onsite');
                      setError(null);
                      if (value === 'company') {
                        setGift(false);
                        setCardMessage('');
                      }
                    }}
                  />
                  {label}
                </label>
              ))}
            </div>

            <button
              type="button"
              className="order__quote-peek"
              onClick={() => {
                setMobileStep('doc');
                scrollCheckoutTop();
              }}
            >
              <span>
                {party === 'company' ? t.quoteTitle : t.orderTitle} · {quoteRef}
              </span>
              <strong>{checkoutMoney.mad(total)}</strong>
            </button>

            <div className="order__fields order__fields--desk">
              {party === 'company' ? (
                <label className="order__field order__float">
                  <input
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    autoComplete="organization"
                    placeholder=" "
                  />
                  <span>{t.fieldCompany}</span>
                </label>
              ) : null}

              <label className="order__field order__float">
                <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" placeholder=" " />
                <span>{t.fieldName}</span>
              </label>

              <label className="order__field order__float is-fixed">
                <PhoneInput
                  international
                  defaultCountry="MA"
                  countryCallingCodeEditable={false}
                  value={phone}
                  onChange={setPhone}
                  className="order__phone"
                />
                <span>{t.fieldPhone}</span>
              </label>

              {party === 'person' ? (
                <label className="order__gift-toggle">
                  <input type="checkbox" checked={gift} onChange={(e) => setGift(e.target.checked)} />
                  {t.giftToggle}
                </label>
              ) : null}

              {isGift ? (
                <>
                  <label className="order__field order__float">
                    <input
                      value={recipientName}
                      onChange={(e) => setRecipientName(e.target.value)}
                      autoComplete="off"
                      placeholder=" "
                    />
                    <span>{t.giftRecipient}</span>
                  </label>
                  <label className="order__field order__float is-fixed">
                    <PhoneInput
                      international
                      defaultCountry="MA"
                      countryCallingCodeEditable={false}
                      value={recipientPhone}
                      onChange={setRecipientPhone}
                      className="order__phone"
                    />
                    <span>{t.giftRecipientPhone}</span>
                  </label>
                  <label className="order__field order__field--message">
                    <span className="sr-only">{t.fieldMessage}</span>
                    <textarea
                      value={cardMessage}
                      onChange={(e) => setCardMessage(e.target.value)}
                      placeholder={t.fieldMessageHint}
                      rows={2}
                    />
                  </label>
                  <label className="order__gift-toggle order__gift-toggle--sub">
                    <input type="checkbox" checked={hidePrices} onChange={(e) => setHidePrices(e.target.checked)} />
                    {t.giftHidePrices}
                  </label>
                </>
              ) : null}
            </div>

            {error && !sheetOpen ? <p className="order__err">{error}</p> : null}

            <button className="order__go order__go--next" type="submit">
              {t.goOn}
              <IconNext />
            </button>
          </form>
        </div>

        {sheetOpen ? (
          <div
            className="order__sheet"
            role="dialog"
            aria-modal="true"
            aria-label={sheetStep === 'receive' ? t.receive : t.payHow}
          >
            <button type="button" className="order__sheet-scrim" tabIndex={-1} aria-hidden="true" onClick={closeSheet} />
            <div className="order__sheet-panel">
              <header className="order__sheet-head">
                {sheetStep === 'pay' && !busy && !sheetLoading ? (
                  <button
                    type="button"
                    className="order__text-btn"
                    onClick={() => {
                      setError(null);
                      setSheetStep('receive');
                    }}
                  >
                    ← {t.orderBackStep}
                  </button>
                ) : (
                  <span />
                )}
                <button type="button" className="order__sheet-x" aria-label="×" onClick={closeSheet} disabled={busy}>
                  ×
                </button>
              </header>

              {sheetLoading || busy ? (
                <div className="order__sheet-load" role="status">
                  <span className="order__spin" aria-hidden="true" />
                  <p>{busy ? t.sending : t.sheetLoading}</p>
                </div>
              ) : sheetStep === 'receive' ? (
                <div className="order__sheet-body" key="receive">
                  <h2 className="order__sheet-title">{t.receive}</h2>
                  <div className="order__choices" role="radiogroup" aria-label={t.receive}>
                    {(
                      [
                        ['courier', t.modeCourierFull, t.courierRow],
                        ['pickup', t.modePickupFull, ''],
                        [
                          'parcel',
                          t.modeParcelFull,
                          t.parcelRow.replace('{amount}', checkoutMoney.mad(parcel?.fee_mad ?? PARCEL_FEE_MAD)),
                        ],
                      ] as const
                    ).map(([value, title, tag]) => {
                      const Icon = RECEIVE_ICONS[value];
                      const place = geo?.label || address.trim();
                      return (
                        <label key={value} className={`order__choice${fulfillment === value ? ' is-on' : ''}`}>
                          <input
                            type="radio"
                            name="fulfillment"
                            value={value}
                            checked={fulfillment === value}
                            onChange={() => {
                              setFulfillment(value);
                              setError(null);
                            }}
                          />
                          <Icon />
                          <strong className="order__choice-txt">
                            {title}
                            {value !== 'pickup' && fulfillment === value ? (
                              <small className={`order__choice-place${place ? '' : ' is-empty'}`}>
                                {geo ? <IconPin /> : null}
                                <span>{place || t.placeHint}</span>
                              </small>
                            ) : null}
                          </strong>
                          {tag ? <em className="order__choice-tag">{tag}</em> : null}
                          <span className="order__choice-dot" aria-hidden="true" />
                        </label>
                      );
                    })}
                  </div>

                  {needsPlace ? (
                    <>
                      <label className="order__field order__float order__float--addr">
                        <div className="order__addr-row">
                          <input
                            value={address}
                            onChange={(e) => {
                              setAddress(e.target.value);
                              setGeo(null);
                            }}
                            autoComplete="street-address"
                            placeholder=" "
                          />
                          <span>{t.fieldAddress}</span>
                          <button
                            type="button"
                            className="order__locate"
                            onClick={() => void locateMe()}
                            disabled={geoBusy}
                            aria-label={t.useLocation}
                            title={t.useLocation}
                          >
                            <IconPin />
                          </button>
                        </div>
                      </label>
                      {geo ? (
                        <div className="order__geo">
                          <div className="order__geo-map">
                            {mapSrc ? (
                              <iframe
                                src={mapSrc}
                                title={geo.label}
                                loading="lazy"
                                referrerPolicy="no-referrer-when-downgrade"
                              />
                            ) : null}
                          </div>
                          <div className="order__geo-route">
                            <img className="order__geo-logo" src="/images/hedonia-Logo.png" alt="" width={28} height={28} />
                            <span className="order__geo-arrow" aria-hidden="true">
                              →
                            </span>
                            <div className="order__geo-to">
                              <p>{geo.label}</p>
                              <p className="order__geo-km">{kmLabel} km</p>
                            </div>
                          </div>
                        </div>
                      ) : null}
                    </>
                  ) : null}
                </div>
              ) : (
                <div className="order__sheet-body" key="pay">
                  <h2 className="order__sheet-title">{t.payHow}</h2>
                  <div className="order__choices" role="radiogroup" aria-label={t.payHow}>
                    {(
                      [
                        ['onsite', t.payOnsiteHint],
                        ['cheque', t.payCheque],
                        ['transfer', t.payTransfer],
                      ] as const
                    ).map(([value, title]) => {
                      const Icon = PAY_ICONS[value];
                      return (
                        <label key={value} className={`order__choice${paymentMethod === value ? ' is-on' : ''}`}>
                          <input
                            type="radio"
                            name="payment"
                            value={value}
                            checked={paymentMethod === value}
                            onChange={() => setPaymentMethod(value)}
                          />
                          <Icon />
                          <strong className="order__choice-txt">{title}</strong>
                          <span className="order__choice-dot" aria-hidden="true" />
                        </label>
                      );
                    })}
                  </div>

                  {party === 'company' ? (
                    <>
                      <label className={`order__field order__float${iceSoftInvalid ? ' is-invalid' : ''}`}>
                        <input
                          value={ice}
                          inputMode="numeric"
                          maxLength={ICE_DIGITS + 4}
                          onChange={(e) => {
                            setIce(onlyDigits(e.target.value).slice(0, ICE_DIGITS));
                            setError(null);
                          }}
                          placeholder=" "
                        />
                        <span>{t.fieldIceOpt}</span>
                      </label>
                      <label
                        className={`order__po${poDrag ? ' is-over' : ''}${poFile ? ' is-on' : ''}`}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setPoDrag(true);
                        }}
                        onDragLeave={() => setPoDrag(false)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setPoDrag(false);
                          const file = e.dataTransfer.files?.[0];
                          if (file) setPoFile(file);
                        }}
                      >
                        <input
                          type="file"
                          accept=".pdf,image/jpeg,image/png,image/webp"
                          onChange={(e) => setPoFile(e.target.files?.[0] || null)}
                        />
                        <span className="order__po-plus" aria-hidden="true">
                          {poFile ? '✓' : '+'}
                        </span>
                        <strong>{poFile ? poFile.name : t.poOptional}</strong>
                        <span className="order__po-ref">
                          <span>{quoteRef}</span>
                          <span>{checkoutMoney.mad(total)}</span>
                        </span>
                        <em>{t.poMention}</em>
                      </label>
                      <button type="button" className="order__po-dl" onClick={savePdf} disabled={pdfBusy}>
                        <IconDownload />
                        {t.quoteTitle} {quoteRef}
                      </button>
                    </>
                  ) : null}
                </div>
              )}

              {!sheetLoading && !busy ? (
                <footer className="order__sheet-foot">
                  {error ? <p className="order__err">{error}</p> : null}
                  <p className="order__sheet-total">
                    <span>{t.totalTtc}</span>
                    <strong>{checkoutMoney.mad(total)}</strong>
                  </p>
                  <button
                    type="button"
                    className="order__go order__go--dark"
                    onClick={sheetStep === 'receive' ? nextFromReceive : () => void onConfirm()}
                  >
                    {sheetStep === 'receive' ? t.goOn : t.confirm}
                  </button>
                </footer>
              ) : null}
            </div>
          </div>
        ) : null}

        <div className="order__mobile-bar" role="navigation" aria-label={t.orderReview}>
          {mobileStep === 'doc' ? (
            <>
              <button
                type="button"
                className="order__text-btn"
                onClick={() => {
                  setMobileStep('info');
                  scrollCheckoutTop();
                }}
              >
                ← {t.orderBackStep}
              </button>
              <button type="button" className="order__go order__go--inline" onClick={() => openSheet()}>
                {t.goOn}
              </button>
            </>
          ) : null}
        </div>

        <footer className="order__desk-foot">
          <Socials />
        </footer>
      </div>
    </div>
  );
}
