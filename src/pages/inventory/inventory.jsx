import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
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
import './inventory.css';
function InventoryContent() {
  const [params, setParams] = useSearchParams(),
    stockFilter = params.get('stock') || '';
  const load = useCatalog(),
    logs = useLoad(() => api('/admin/inventory-logs')),
    [q, setQ] = useState(''),
    [selected, setSelected] = useState(null),
    [delta, setDelta] = useState(''),
    [reason, setReason] = useState(''),
    [err, setErr] = useState(''),
    [busy, setBusy] = useState(false);
  const allVariants = (load.data?.products || []).flatMap((p) =>
    p.variants.map((v) => ({ ...v, name: p.name }))
  );
  const items = allVariants.filter(
    (x) =>
      `${x.name} ${x.sku}`.toLowerCase().includes(q.toLowerCase()) &&
      (!stockFilter ||
        (stockFilter === 'low'
          ? x.active && x.stock <= x.threshold
          : stockFilter === 'out'
            ? x.stock === 0
            : x.stock > x.threshold))
  );
  return (
    <>
      <PageHead
        title="Inventory"
        description="Single-product stock is shared automatically with combo packs."
      />
      <State {...load} retry={load.reload}>
        <div className="panel stack">
          <div className="toolbar">
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search product or SKU"
              aria-label="Search inventory"
            />
            <select
              aria-label="Stock filter"
              value={stockFilter}
              onChange={(e) =>
                setParams(e.target.value ? { stock: e.target.value } : {})
              }
            >
              <option value="">All stock levels</option>
              <option value="low">Low stock (includes sold out)</option>
              <option value="out">Out of stock</option>
              <option value="healthy">Above threshold</option>
            </select>
          </div>
          <div className="responsive-table">
            <table>
              <thead>
                <tr>
                  {['Product', 'SKU', 'Stock', 'Status', 'Action'].map((s) => (
                    <th key={s}>{s}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((v) => (
                  <tr key={v._id}>
                    <td data-label="Product">
                      <b>{v.name}</b>
                      <small>{v.weight}</small>
                    </td>
                    <td data-label="SKU">{v.sku}</td>
                    <td data-label="Stock">{v.stock}</td>
                    <td data-label="Status">
                      <Status
                        value={
                          v.stock === 0
                            ? 'out of stock'
                            : v.stock <= v.threshold
                              ? 'low stock'
                              : 'in stock'
                        }
                      />
                    </td>
                    <td data-label="Action">
                      <button
                        className="btn outline small"
                        onClick={() => {
                          setSelected(v);
                          setDelta('');
                          setReason('');
                          setErr('');
                        }}
                      >
                        Adjust stock
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!items.length && <Empty title="No inventory yet" />}
        </div>
        <div className="panel stack">
          <h2>Calculated combo availability</h2>
          {load.data?.combos.map((c) => (
            <div className="dash-line" key={c._id}>
              <b>{c.name}</b>
              <strong>{c.stock} packs</strong>
            </div>
          ))}
        </div>
      </State>
      <div className="panel stack">
        <h2>Stock history</h2>
        <State {...logs} retry={logs.reload}>
          {(logs.data || []).slice(0, 50).map((l) => (
            <div className="dash-line" key={l._id}>
              <div>
                <b>
                  {allVariants.find((x) => x._id === String(l.variant))?.name ||
                    'Variant'}
                </b>
                <small>
                  {l.reason} · {date(l.createdAt)}
                </small>
              </div>
              <strong>
                {l.delta > 0 ? '+' : ''}
                {l.delta}
              </strong>
            </div>
          ))}
          {!logs.data?.length && <Empty title="No stock movements" />}
        </State>
      </div>
      {selected && (
        <Modal title="Adjust stock" close={() => setSelected(null)} busy={busy}>
          <p>
            {selected.name} · {selected.weight} · {selected.stock} in stock
          </p>
          <form
            className="stack"
            onSubmit={async (e) => {
              e.preventDefault();
              if (busy) return;
              setErr('');
              setBusy(true);
              try {
                await api('/admin/inventory/' + selected._id, {
                  method: 'POST',
                  body: { delta: Number(delta), reason },
                });
                setSelected(null);
                load.reload();
                logs.reload();
              } catch (e) {
                setErr(e.message);
              } finally {
                setBusy(false);
              }
            }}
          >
            <Field
              label="Change (+ add / − remove)"
              type="number"
              step="1"
              required
              value={delta}
              onChange={(e) => setDelta(e.target.value)}
            />
            <Field
              label="Reason"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
            {err && <div className="error-box">{err}</div>}
            <button className="btn" disabled={busy}>
              Save adjustment
            </button>
          </form>
        </Modal>
      )}
    </>
  );
}
export function Inventory(props) {
  return (
    <div className="page-inventory">
      <InventoryContent {...props} />
    </div>
  );
}
