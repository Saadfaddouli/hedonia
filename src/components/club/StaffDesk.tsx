import { useCallback, useEffect, useRef, useState } from 'react';
import type { OrderStatus } from '../../lib/orderTrack';
import {
  readStaffToken,
  staffCheck,
  staffEditLine,
  staffMarkPaid,
  staffOrders,
  staffSetStatus,
  watchStaff,
  type StaffOrder,
} from '../../lib/staffDesk';
import CardDesk from './staff/CardDesk';
import OrderBoard from './staff/OrderBoard';
import OrderDrawer from './staff/OrderDrawer';
import { ERRORS, errText } from './staff/staffText';

type Tab = 'orders' | 'card';

export default function StaffDesk() {
  const [token, setToken] = useState('');
  const [who, setWho] = useState('');
  const [denied, setDenied] = useState(false);
  const [tab, setTab] = useState<Tab>('orders');
  const [error, setError] = useState<string | null>(null);
  const [orders, setOrders] = useState<StaffOrder[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [flash, setFlash] = useState<Record<string, string>>({});
  const [online, setOnline] = useState<string[]>([]);
  const [fresh, setFresh] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<StaffOrder | null>(null);
  const [cardKey, setCardKey] = useState('');
  const known = useRef<Set<string> | null>(null);

  const load = useCallback(async (t: string) => {
    const list = await staffOrders(t);
    const prev = known.current;
    if (prev) {
      const added = list.filter((o) => !prev.has(o.id));
      if (added.length) {
        setFresh((f) => new Set([...f, ...added.map((o) => o.id)]));
        setToast(added[0]);
        navigator.vibrate?.(120);
      }
    }
    known.current = new Set(list.map((o) => o.id));
    setOrders(list);
  }, []);

  useEffect(() => {
    const t = readStaffToken();
    if (!t) return;
    const carte = new URLSearchParams(window.location.search).get('carte') || '';
    staffCheck(t)
      .then((me) => {
        setToken(t);
        setWho(me.who || 'équipe');
        load(t).catch((err) => setError(errText(err)));
        if (carte) {
          setTab('card');
          setCardKey(carte);
          window.history.replaceState(null, '', window.location.pathname);
        }
      })
      .catch((err) => {
        if (errText(err) === ERRORS.staff_session_invalid) window.location.replace('/studio-3d');
        else setDenied(true);
      });
  }, [load]);

  useEffect(() => {
    if (!token || !who) return;
    let timer = 0;
    const refresh = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => void load(token).catch(() => undefined), 250);
    };
    const stop = watchStaff(who, refresh, setOnline);
    const poll = window.setInterval(refresh, 60000);
    return () => {
      stop();
      window.clearInterval(poll);
      window.clearTimeout(timer);
    };
  }, [token, who, load]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 6000);
    return () => window.clearTimeout(id);
  }, [toast]);

  const patchLocal = (id: string, patch: Partial<StaffOrder>) =>
    setOrders((list) => list.map((o) => (o.id === id ? { ...o, ...patch } : o)));

  async function run(id: string, job: () => Promise<unknown>) {
    setError(null);
    setBusyId(id);
    try {
      await job();
      await load(token);
    } catch (err) {
      setError(errText(err));
      await load(token).catch(() => undefined);
    } finally {
      setBusyId(null);
    }
  }

  const onStatus = (id: string, status: OrderStatus) =>
    run(id, () => {
      patchLocal(id, { status });
      return staffSetStatus(token, id, status);
    });

  const onLine = (o: StaffOrder, index: number, patch: { quantity?: number; removed?: boolean }) =>
    run(o.id, () => {
      patchLocal(o.id, { lines: o.lines.map((l, i) => (i === index ? { ...l, ...patch } : l)) });
      return staffEditLine(token, o.id, index, patch);
    });

  const onPaid = (o: StaffOrder) =>
    run(o.id, async () => {
      const r = await staffMarkPaid(token, o.id);
      setFlash((f) => ({
        ...f,
        [o.id]: r.stamps ? `+${r.stamps} tampon${r.stamps > 1 ? 's' : ''}` : r.has_card ? '' : 'Sans carte fidélité',
      }));
    });

  const openOrder = (id: string) => {
    setOpenId(id);
    setFresh((f) => {
      const n = new Set(f);
      n.delete(id);
      return n;
    });
  };

  if (denied) {
    return (
      <section className="staff staff--empty">
        <p className="club__line">{ERRORS.staff_session_invalid}</p>
      </section>
    );
  }

  if (!token) return <section className="staff" aria-hidden />;

  const current = orders.find((o) => o.id === openId) || null;

  return (
    <section className="staff staff--board">
      <header className="staff__bar">
        <nav className="staff__tabs" aria-label="Équipe">
          <button type="button" className={tab === 'orders' ? 'is-on' : ''} onClick={() => setTab('orders')}>
            Commandes
          </button>
          <button type="button" className={tab === 'card' ? 'is-on' : ''} onClick={() => setTab('card')}>
            Cartes
          </button>
        </nav>
        <p className="staff__online" aria-label="Équipe connectée">
          {online.map((n) => (
            <span key={n} className={n === who ? 'is-me' : undefined}>
              {n.split(/[._-]/).pop()}
            </span>
          ))}
        </p>
      </header>

      {error ? <p className="club__error">{error}</p> : null}

      {tab === 'orders' ? (
        <OrderBoard
          orders={orders}
          busyId={busyId}
          freshIds={fresh}
          onOpen={openOrder}
          onMove={(id, s) => void onStatus(id, s)}
        />
      ) : (
        <CardDesk token={token} initial={cardKey} onError={setError} />
      )}

      {current ? (
        <OrderDrawer
          order={current}
          busy={busyId === current.id}
          flash={flash[current.id]}
          onClose={() => setOpenId(null)}
          onStatus={(s) => void onStatus(current.id, s)}
          onLine={(i, p) => void onLine(current, i, p)}
          onPaid={() => void onPaid(current)}
        />
      ) : null}

      {toast ? (
        <button
          type="button"
          className="staff__toast"
          onClick={() => {
            openOrder(toast.id);
            setTab('orders');
            setToast(null);
          }}
        >
          <b>Nouvelle commande</b> {toast.ref} · {toast.company || toast.name}
        </button>
      ) : null}
    </section>
  );
}
