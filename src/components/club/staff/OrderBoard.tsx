import { useState } from 'react';
import type { OrderStatus } from '../../../lib/orderTrack';
import type { StaffOrder } from '../../../lib/staffDesk';
import { COLUMNS, FULFILLMENT, mad, when } from './staffText';

type Props = {
  orders: StaffOrder[];
  busyId: string | null;
  freshIds: Set<string>;
  onOpen: (id: string) => void;
  onMove: (id: string, status: OrderStatus) => void;
};

function columnOf(o: StaffOrder): OrderStatus {
  return o.status === 'cancelled' ? 'delivered' : o.status;
}

export default function OrderBoard({ orders, busyId, freshIds, onOpen, onMove }: Props) {
  const [col, setCol] = useState<OrderStatus>('received');
  const [over, setOver] = useState<OrderStatus | null>(null);

  const byCol = (s: OrderStatus) => orders.filter((o) => columnOf(o) === s);

  return (
    <div className="board">
      <nav className="board__tabs" aria-label="Statuts">
        {COLUMNS.map((c) => (
          <button
            key={c.status}
            type="button"
            className={col === c.status ? 'is-on' : ''}
            onClick={() => setCol(c.status)}
          >
            {c.label}
            <span>{byCol(c.status).length}</span>
          </button>
        ))}
      </nav>

      <div className="board__cols">
        {COLUMNS.map((c) => {
          const list = byCol(c.status);
          return (
            <section
              key={c.status}
              className={`board__col${col === c.status ? ' is-on' : ''}${over === c.status ? ' is-over' : ''}`}
              onDragOver={(e) => {
                e.preventDefault();
                setOver(c.status);
              }}
              onDragLeave={() => setOver(null)}
              onDrop={(e) => {
                e.preventDefault();
                setOver(null);
                const id = e.dataTransfer.getData('text/plain');
                const o = orders.find((x) => x.id === id);
                if (o && o.status !== c.status) onMove(id, c.status);
              }}
            >
              <h2 className="board__head">
                {c.label} <span>{list.length}</span>
              </h2>
              <ul className="board__list">
                {list.map((o) => (
                  <li
                    key={o.id}
                    draggable={o.status !== 'cancelled'}
                    onDragStart={(e) => e.dataTransfer.setData('text/plain', o.id)}
                    className={`board__card${o.status === 'cancelled' ? ' is-off' : ''}${
                      freshIds.has(o.id) ? ' is-fresh' : ''
                    }${busyId === o.id ? ' is-busy' : ''}`}
                  >
                    <button type="button" onClick={() => onOpen(o.id)}>
                      <span className="board__who">
                        <strong>{o.company || o.name || '—'}</strong>
                        <em>{mad(o.total_mad)}</em>
                      </span>
                      <span className="board__meta">
                        <b>{o.ref}</b>
                        <span>{FULFILLMENT[o.fulfillment] || o.fulfillment}</span>
                        <span>{when(o.created_at)}</span>
                        {o.paid_at ? <span className="board__paid">Payée</span> : null}
                        {o.status === 'cancelled' ? <span>Annulée</span> : null}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
