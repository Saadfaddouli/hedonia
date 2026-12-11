import type { Fulfillment } from '../../lib/submitOrder';
import { ORDER_FLOW, type OrderStatus } from '../../lib/orderTrack';
import { ui } from '../../i18n/copy';

type UI = ReturnType<typeof ui>;

const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

function IcoReceived() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path {...stroke} d="M6 4.5h12v15l-2-1.3-2 1.3-2-1.3-2 1.3-2-1.3-2 1.3z" />
      <path {...stroke} d="m9 11 2 2 4-4" />
    </svg>
  );
}

function IcoPreparing() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path {...stroke} d="M5 9.5h14v10H5zM4 6.5h16v3H4zM12 6.5v13" />
      <path {...stroke} d="M12 6.5C10.5 3.5 7.5 4 8.3 5.8 9 7 12 6.5 12 6.5s3-.5 3.7-1.7c.8-1.8-2.2-2.3-3.7.7" />
    </svg>
  );
}

function IcoOnWay() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle {...stroke} cx="6.5" cy="17" r="2.5" />
      <circle {...stroke} cx="17.5" cy="17" r="2.5" />
      <path {...stroke} d="M9 17h6l-2.5-6H9M15 7.5h2.5l2 9.5" />
    </svg>
  );
}

function IcoParcel() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path {...stroke} d="M4 7.5 12 4l8 3.5v9L12 20l-8-3.5zM4 7.5l8 3.5 8-3.5M12 11v9" />
    </svg>
  );
}

function IcoShop() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path {...stroke} d="M4 10.5 6.2 5h11.6L20 10.5M5 10.5V19h14v-8.5M9.5 19v-4.5h5V19" />
    </svg>
  );
}

function IcoDone() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path {...stroke} d="M4.5 11 12 4.5l7.5 6.5V19.5h-15z" />
      <path {...stroke} d="m9 14 2.2 2.2L15.5 12" />
    </svg>
  );
}

export function stepLabel(t: UI, status: OrderStatus, fulfillment: Fulfillment): string {
  switch (status) {
    case 'received':
      return t.trackReceived;
    case 'preparing':
      return t.trackPreparing;
    case 'ready':
      return fulfillment === 'pickup' ? t.trackReady : fulfillment === 'parcel' ? t.trackShipped : t.trackOnWay;
    case 'delivered':
      return fulfillment === 'pickup' ? t.trackPicked : t.trackDelivered;
    default:
      return t.trackCancelled;
  }
}

function stepIcon(status: OrderStatus, fulfillment: Fulfillment) {
  if (status === 'received') return <IcoReceived />;
  if (status === 'preparing') return <IcoPreparing />;
  if (status === 'ready') return fulfillment === 'pickup' ? <IcoShop /> : fulfillment === 'parcel' ? <IcoParcel /> : <IcoOnWay />;
  return <IcoDone />;
}

type Props = {
  t: UI;
  status: OrderStatus;
  fulfillment: Fulfillment;
  compact?: boolean;
};

export default function OrderTracker({ t, status, fulfillment, compact }: Props) {
  if (status === 'cancelled') {
    return (
      <div className="track track--off" role="status">
        <p className="track__now">{t.trackCancelled}</p>
      </div>
    );
  }
  const at = Math.max(0, ORDER_FLOW.indexOf(status));
  const done = status === 'delivered';
  const fill = done ? 100 : ((at + 0.5) / ORDER_FLOW.length) * 100;
  return (
    <div className={`track${compact ? ' track--compact' : ''}${done ? ' is-complete' : ''}`} role="status" aria-live="polite">
      {compact ? null : <p className="track__now">{stepLabel(t, status, fulfillment)}</p>}
      <div className="track__bar" aria-hidden="true">
        <span style={{ width: `${fill}%` }} />
      </div>
      <ol className="track__steps">
        {ORDER_FLOW.map((s, i) => (
          <li
            key={s}
            className={`track__step${i < at || done ? ' is-done' : ''}${i === at && !done ? ' is-now' : ''}`}
            aria-current={i === at ? 'step' : undefined}
            aria-label={stepLabel(t, s, fulfillment)}
            title={stepLabel(t, s, fulfillment)}
          >
            <span className="track__ico">{stepIcon(s, fulfillment)}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
