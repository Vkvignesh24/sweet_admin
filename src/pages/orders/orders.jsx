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
  MapPin,
  Phone,
  FileText,
  Truck,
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
import { businessDay, businessDate, addressText, hasGPS, mapsUrl, pendingDelivery, todayOrders } from '../../delivery-utils.js';
import { downloadOrders, printOrders } from '../../order-export.js';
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
    [payment, setPayment] = useState(''),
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
  const orders = filterOrders(load.data || [], { status, query: q, from, to, payment }),
    counts = orderCounts(load.data || []);
  const today = todayOrders(load.data || []), delivery = pendingDelivery(load.data || []);
  const current = Math.min(page, Math.ceil(orders.length / 10) || 1);
  return (
    <>
      <PageHead
        title="Orders"
        description="Review orders, confirm them and mark them as delivered."
      />
      <State {...load} retry={load.reload}>
        <div className="panel stack">
          <div className="order-export-tools">
            <div><b>Daily operations</b><small>Today and delivery queue · India time (IST)</small></div>
            <button className="btn outline small" disabled={!today.length} onClick={() => downloadOrders(today, 'today')}><Download size={16} /> Today CSV ({today.length})</button>
            <button className="btn outline small" disabled={!today.length} onClick={() => printOrders(today, `Today’s orders · ${businessDay()}`)}><FileText size={16} /> Today PDF</button>
            <button className="btn small" disabled={!delivery.length} onClick={() => printOrders(delivery, 'Confirmed orders awaiting delivery')}><Truck size={16} /> Delivery PDF ({delivery.length})</button>
          </div>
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
              placeholder="Search order, phone, name or area"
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
              min={from || undefined}
              value={to}
              onChange={(e) => {
                setTo(e.target.value);
                setPage(1);
              }}
            />
            <Field label="Payment"><select value={payment} onChange={e => { setPayment(e.target.value); setPage(1); }}><option value="">All payments</option><option value="PAID">Paid</option><option value="UNPAID">Unpaid</option></select></Field>
          </div>
          <div className="order-filter-actions">
            <button className="btn outline small" onClick={() => {setFrom(businessDay());setTo(businessDay());setPage(1);}}>Today</button>
            <button className="btn outline small" onClick={() => {setQ('');setFrom('');setTo('');setPayment('');setStatus('');setPage(1);}}>Clear filters</button>
            <span className="grow" />
            <button className="btn outline small" disabled={!orders.length} onClick={() => downloadOrders(orders, 'filtered')}><Download size={15}/> Export filtered CSV</button>
            <button className="btn outline small" disabled={!orders.length} onClick={() => printOrders(orders, 'Filtered orders')}><FileText size={15}/> Export filtered PDF</button>
          </div>
          {from && to && from > to && <p className="error-box">Choose an end date on or after the start date.</p>}
          {orders.length ? (
            <div className="responsive-table">
              <table>
                <thead>
                  <tr>
                    {[
                      'Order',
                      'Customer / mobile',
                      'Delivery address',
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
                        <div className="order-cell-content"><b>{o.number}</b>
                        <small>
                          {o.items.reduce((n, i) => n + i.quantity, 0)} items
                        </small></div>
                      </td>
                      <td data-label="Customer">
                        <div className="order-cell-content"><b>{o.customer?.name || 'Not recorded'}</b>
                        {o.customer?.phone ? <a className="order-phone" href={'tel:' + String(o.customer.phone).replace(/[^+0-9]/g,'')}>{o.customer.phone}</a> : <small>Not recorded</small>}</div>
                      </td>
                      <td data-label="Delivery address" className="order-address-cell">
                        <div className="order-cell-content"><span>{addressText(o.customer || {}) || 'Not recorded'}</span>
                        {mapsUrl(o.customer || {}) && <a className="order-map" href={mapsUrl(o.customer || {})} target="_blank" rel="noopener noreferrer"><MapPin size={14}/>{hasGPS(o.customer || {}) ? 'GPS location' : 'Search address'}</a>}</div>
                      </td>
                      <td data-label="Amount">{money(o.total)}</td>
                      <td data-label="Payment">
                        <div className="order-cell-content"><Status value={o.paymentStatus} />
                        <small>COD</small></div>
                      </td>
                      <td data-label="Status">
                        <Status value={o.status} />
                      </td>
                      <td data-label="Date">{businessDate(o.createdAt)}</td>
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
          <b>{businessDate(o.createdAt)}</b>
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
      <div className="order-customer-info stack">
        <b>{o.customer?.name || 'Not recorded'}</b>
        {o.customer?.phone && <a className="order-phone" href={'tel:' + String(o.customer.phone).replace(/[^+0-9]/g,'')}><Phone size={15}/> {o.customer.phone}</a>}
        <div>{addressText(o.customer || {}) || 'Address not recorded'}</div>
        {o.customer?.email && <small>{o.customer.email}</small>}
        {o.customer?.instructions && <small>Delivery notes: {o.customer.instructions}</small>}
        {mapsUrl(o.customer || {}) && <a className="btn outline small" href={mapsUrl(o.customer || {})} target="_blank" rel="noopener noreferrer"><MapPin size={16}/> {hasGPS(o.customer || {}) ? 'Open GPS location in Google Maps' : 'Search address in Google Maps'}</a>}
        <small>{hasGPS(o.customer || {}) ? `GPS accuracy: approximately ${o.customer.location.accuracy ?? 'unknown'} m` : 'No GPS location shared. Map search uses the written address.'}</small>
      </div>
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
        <button className="btn outline" onClick={() => printOrders([o], `Order ${o.number}`)}>
          Export order PDF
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
