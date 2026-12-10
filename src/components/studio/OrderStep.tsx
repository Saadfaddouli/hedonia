import { packageLabel } from '../../lib/catalog';
import { MAX_QTY, MIN_QTY, fmtMad, nextTier, type Quote, type StudioProduct } from './pricing';

type BodyProps = {
  product: StudioProduct | null;
  dims: string;
  pkg: number;
  onPkg: (i: number) => void;
  qty: number;
  onQty: (n: number) => void;
  q: Quote;
  onPdf: () => void;
  onSheet: () => void;
  busy: boolean;
};

export function OrderBody({ product, dims, pkg, onPkg, qty, onQty, q, onPdf, onSheet, busy }: BodyProps) {
  const setQty = (n: number) => onQty(Math.max(MIN_QTY, Math.min(MAX_QTY, Math.round(n) || MIN_QTY)));
  const tier = nextTier(q.qty);
  const price = (mad: number) => (product ? fmtMad(mad) : '•••• MAD');
  return (
    <>
      {product ? (
        <>
          <p className="pz__real">
            {product.image ? <img src={product.image} alt="" /> : null}
            <span>
              {product.name}
              <small>{dims}</small>
            </span>
          </p>
          <h3 className="pz__h">Garniture</h3>
          <ul className="pz__mats pz__fills" role="listbox" aria-label="Garniture">
            {product.packages.map((k, i) => (
              <li key={`${k.price_level}-${i}`}>
                <button type="button" role="option" aria-selected={pkg === i} className={pkg === i ? 'is-on' : ''} onClick={() => onPkg(i)}>
                  <span className="pz__mat-name">{packageLabel(k)}</span>
                  <span className="pz__fill-price">{fmtMad(k.price_mad)}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      <h3 className="pz__h">Quantité</h3>
      <div className="pz__qty">
        <button type="button" aria-label="Moins" disabled={qty <= MIN_QTY} onClick={() => setQty(qty - 1)}>
          −
        </button>
        <input inputMode="numeric" aria-label="Quantité" value={qty} onChange={(e) => onQty(Number(e.target.value.replace(/\D/g, '')) || 0)} onBlur={() => setQty(qty)} />
        <button type="button" aria-label="Plus" disabled={qty >= MAX_QTY} onClick={() => setQty(qty + 1)}>
          +
        </button>
        <small>{tier ? `−${tier.rate * 100} % dès ${tier.at}` : `−10 % appliqué`}</small>
      </div>

      <dl className={`pz__bill${product ? '' : ' is-off'}`}>
        {product ? null : <dt className="pz__soon">Non disponible pour le moment</dt>}
        <dt>Coffret garni</dt>
        <dd>{price(q.box)}</dd>
        <dt>Personnalisation{q.rate ? ` −${Math.round(q.rate * 100)} %` : ''}</dt>
        <dd>{price(q.perBoxNet)}</dd>
        <dt className="is-sum">Par coffret × {q.qty}</dt>
        <dd className="is-sum">{price(q.unit * q.qty)}</dd>
        {q.setupList.map((it) => (
          <FragmentRow key={it.label} label={it.label} value={price(it.mad)} />
        ))}
        <dt className="is-total">Total TTC</dt>
        <dd className="is-total">{price(q.total)}</dd>
      </dl>

      <div className="pz__docs">
        <button type="button" onClick={onPdf} disabled={busy || !product}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M4 1.5h5.5L13 5v9.5H4z M9.5 1.5V5H13 M6.5 9h4 M6.5 11.5h4" />
          </svg>
          {busy ? 'Préparation…' : 'Devis PDF'}
        </button>
        <button type="button" onClick={onSheet}>
          <svg viewBox="0 0 16 16" aria-hidden="true">
            <path d="M2 2.5h12v11H2z M2 6h12 M6 6v7.5" />
          </svg>
          Fiche technique
        </button>
      </div>
    </>
  );
}

function FragmentRow({ label, value }: { label: string; value: string }) {
  return (
    <>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </>
  );
}

export function OrderFoot({ disabled, added, onAdd, onCheckout }: { disabled: boolean; added: boolean; onAdd: () => void; onCheckout: () => void }) {
  return (
    <>
      <button type="button" className="pz__save" disabled={disabled || added} onClick={onAdd}>
        {added ? 'Ajouté ✓' : 'Au panier'}
      </button>
      <button type="button" className="pz__finish" disabled={disabled} onClick={onCheckout}>
        Commander
      </button>
    </>
  );
}
