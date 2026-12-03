import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ShoppingBag,
  Wallet,
  Boxes,
  Package,
  Users,
  Layers,
  AlertTriangle,
  CheckCircle,
  Clock,
  Download,
  ArrowRight,
} from 'lucide-react';
import {
  api,
  money,
  date,
  State,
  Empty,
  Status,
  Field,
  Pic,
  useLoad,
} from '../../shared';
import { PageHead, useCatalog } from '../../catalog';
import { Modal } from '../../operations.jsx';
import './orders.css';
import {
  filterOrders,
  orderCounts,
  componentUnits,
} from '../../order-utils.js';
function OrdersContent() {
  const load = useLoad(() => api('/admin/orders')),
    [params, setParams] = useSearchParams(),
    [q, setQ] = useState(''),
    [from, setFrom] = useState(''),
    [to, setTo] = useState(''),
    [page, setPage] = useState(1);
  const status = params.get('status') || '',
    selected = (load.data || []).find(
      (o) => String(o._id) === params.get('order')
    );
  const setSelected = (o) => {
    const next = new URLSearchParams(params);
    if (o) next.set('order', o._id);
    else next.delete('order');
    setParams(next, { replace: true });
  };
  const setStatus = (s) => {
    const next = new URLSearchParams(params);
    if (s) next.set('status', s);
    else next.delete('status');
    next.delete('order');
    setParams(next, { replace: true });
  };
  const orders = filterOrders(load.data || [], { status, query: q, from, to }),
    counts = orderCounts(load.data || []);
  const current = Math.min(page, Math.ceil(orders.length / 10) || 1);
  return (
    <>
      <PageHead
        title="Orders"
        description="Review orders, confirm them and mark them as delivered."
      />
      <State {...load} retry={load.reload}>
        <div className="panel stack">
          <div className="order-totals">
            {[
              ['All orders', counts.all],
              ['Placed', counts.PLACED],
              ['Confirmed', counts.CONFIRMED],
              ['Delivered', counts.DELIVERED],
            ].map(([label, n]) => (
              <div key={label}>
                <small>{label}</small>
                <strong>{n}</strong>
              </div>
            ))}
          </div>
          <div className="tabs">
            {['', 'PLACED', 'CONFIRMED', 'DELIVERED', 'CANCELLED'].map((s) => (
              <button
                key={s}
                className={status === s ? 'on' : ''}
                aria-pressed={status === s}
                onClick={() => {
                  setStatus(s);
                  setPage(1);
                }}
              >
                {s ? s[0] + s.slice(1).toLowerCase() : 'All orders'}
              </button>
            ))}
          </div>
          <div className="toolbar">
            <input
              aria-label="Search orders"
              placeholder="Search order, customer or phone"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
            />
            <Field
              label="From"
              type="date"
              value={from}
              onChange={(e) => {
                setFrom(e.target.value);
                setPage(1);
              }}
            />
            <Field
              label="To"
              type="date"
              value={to}
              onChange={(e) => {
                setTo(e.target.value);
                setPage(1);
              }}
            />
          </div>
          {orders.length ? (
            <div className="responsive-table">
              <table>
                <thead>
                  <tr>
                    {[
                      'Order',
                      'Customer',
                      'Amount',
                      'Payment',
                      'Status',
                      'Date',
                      'Actions',
                    ].map((s) => (
                      <th key={s}>{s}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {orders.slice((current - 1) * 10, current * 10).map((o) => (
                    <tr key={o._id}>
                      <td data-label="Order">
                        <b>{o.number}</b>
                        <small>
                          {o.items.reduce((n, i) => n + i.quantity, 0)} items
                        </small>
                      </td>
                      <td data-label="Customer">
                        <b>{o.customer?.name}</b>
                        <small>{o.customer?.phone}</small>
                      </td>
                      <td data-label="Amount">{money(o.total)}</td>
                      <td data-label="Payment">
                        <Status value={o.paymentStatus} />
                        <small>COD</small>
                      </td>
                      <td data-label="Status">
                        <Status value={o.status} />
                      </td>
                      <td data-label="Date">{date(o.createdAt)}</td>
                      <td data-label="Actions">
                        <button
                          className="btn outline small"
                          onClick={() => setSelected(o)}
                        >
                          View / manage
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty title="No matching orders" />
          )}
          <div className="row between">
            <small>{orders.length} orders</small>
            <div className="row">
              <button
                className="btn outline small"
                disabled={current <= 1}
                onClick={() => setPage(current - 1)}
              >
                Previous
              </button>
              <button
                className="btn outline small"
                disabled={current * 10 >= orders.length}
                onClick={() => setPage(current + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </State>
      {selected && (
        <OrderModal
          initial={selected}
          close={() => setSelected(null)}
          refresh={(o) => {
            load.setData((rows) => rows.map((r) => (r._id === o._id ? o : r)));
          }}
        />
      )}
    </>
  );
}
function OrderModal({ initial: o, close, refresh }) {
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [reason, setReason] = useState(''),
    [cancel, setCancel] = useState(false);
  async function change(path, status) {
    if (busy) return;
    setError('');
    setBusy(true);
    try {
      refresh(
        await api(`/admin/orders/${o._id}/${path}`, {
          method: 'PATCH',
          body: { status, reason },
        })
      );
      setCancel(false);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal title={o.number} close={close} busy={busy}>
      <div className="order-meta">
        <div>
          <small>Order status</small>
          <Status value={o.status} />
        </div>
        <div>
          <small>Payment · COD</small>
          <Status value={o.paymentStatus} />
        </div>
        <div>
          <small>Placed on</small>
          <b>{date(o.createdAt)}</b>
        </div>
      </div>
      <div className="order-steps">
        {['PLACED', 'CONFIRMED', 'DELIVERED'].map((s, i) => (
          <div
            className={
              o.status !== 'CANCELLED' &&
              i <= ['PLACED', 'CONFIRMED', 'DELIVERED'].indexOf(o.status)
                ? 'done'
                : ''
            }
            key={s}
          >
            <CheckCircle size={20} />
            <small>{s}</small>
          </div>
        ))}
      </div>
      <h3>Customer & delivery address</h3>
      <p className="order-customer-info">
        {o.customer?.name} · {o.customer?.phone}
        <br />
        {o.customer?.address}, {o.customer?.city}, {o.customer?.state}{' '}
        {o.customer?.pin}
        <br />
        {o.customer?.email}
        <br />
        {o.customer?.instructions}
      </p>
      <h3>
        Ordered products{' '}
        <small>({o.items.reduce((n, i) => n + i.quantity, 0)} packs)</small>
      </h3>
      {o.items.map((x, i) => (
        <div className="dash-line" key={i}>
          <Pic className="tiny-image" src={x.image} alt="" />
          <div className="grow">
            <b>{x.name}</b>
            <small>
              {x.weight || 'Combo pack'} × {x.quantity} · {money(x.price)} each
            </small>
            <small>SKU: {x.sku || '—'}</small>
            {x.parts?.map((p) => (
              <small key={p.variant}>
                {p.name} · {p.weight} × {componentUnits(p, x)} total (
                {p.quantity} per pack)
              </small>
            ))}
          </div>
          <b>{money(x.price * x.quantity)}</b>
        </div>
      ))}
      <div className="summary-box stack">
        <div className="row between">
          Subtotal <b>{money(o.subtotal)}</b>
        </div>
        {o.discount > 0 && (
          <div className="row between">
            Discount <b>{money(o.discount)}</b>
          </div>
        )}
        <div className="row between">
          Delivery <b>{money(o.shipping)}</b>
        </div>
        <div className="row between">
          Total <strong className="price">{money(o.total)}</strong>
        </div>
      </div>
      <div className="row">
        {o.status === 'PLACED' && (
          <button
            className="btn"
            disabled={busy}
            onClick={() => change('status', 'CONFIRMED')}
          >
            Confirm order
          </button>
        )}
        {o.status === 'CONFIRMED' && (
          <button
            className="btn"
            disabled={busy}
            onClick={() => change('status', 'DELIVERED')}
          >
            Mark as delivered
          </button>
        )}
        {o.status !== 'CANCELLED' && (
          <button
            className="btn outline"
            disabled={busy}
            onClick={() => {
              if (
                window.confirm(
                  o.paymentStatus === 'PAID'
                    ? 'Mark unpaid only after resolving collected payment?'
                    : 'Confirm cash payment has actually been received?'
                )
              )
                change(
                  'payment',
                  o.paymentStatus === 'PAID' ? 'UNPAID' : 'PAID'
                );
            }}
          >
            {o.paymentStatus === 'PAID' ? 'Mark unpaid' : 'Mark paid'}
          </button>
        )}
        {['PLACED', 'CONFIRMED'].includes(o.status) && (
          <button
            className="btn danger"
            disabled={busy}
            onClick={() => setCancel(!cancel)}
          >
            Cancel order
          </button>
        )}
        <button className="btn outline" onClick={() => window.print()}>
          Print receipt
        </button>
      </div>
      {cancel && (
        <div className="stack">
          <Field
            label="Cancellation reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <button
            className="btn danger"
            disabled={busy || !reason.trim()}
            onClick={() => change('status', 'CANCELLED')}
          >
            Confirm cancellation
          </button>
        </div>
      )}
      {error && <div className="error-box">{error}</div>}
      <h3>Activity history</h3>
      {(o.history || []).map((h, i) => (
        <small key={i}>
          {new Date(h.at).toLocaleString()} · {h.status || h.paymentStatus}{' '}
          {h.reason || ''}
        </small>
      ))}
    </Modal>
  );
}
export function Orders(props) {
  return (
    <div className="page-orders">
      <OrdersContent {...props} />
    </div>
  );
}
