import React, { useState } from 'react';
import { Link } from 'react-router-dom';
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
import './reports.css';
import { filterOrders } from '../../order-utils.js';
function ReportsContent() {
  const load = useLoad(() => api('/admin/orders')),
    [from, setFrom] = useState(''),
    [to, setTo] = useState('');
  const rows = filterOrders(load.data || [], { from, to });
  const valid = rows.filter((o) => o.status !== 'CANCELLED');
  const paid = valid.filter((o) => o.paymentStatus === 'PAID');
  const sum = (xs) => xs.reduce((n, o) => n + o.total, 0);
  const days = {};
  for (const o of paid) {
    const k = new Date(o.createdAt).toLocaleDateString('sv-SE');
    days[k] = (days[k] || 0) + o.total;
  }
  const max = Math.max(1, ...Object.values(days));
  const products = {};
  for (const o of valid)
    for (const i of o.items) {
      const key = i.type + ' ' + i.name;
      products[key] = (products[key] || 0) + i.quantity;
    }
  function csv() {
    const cell = (x) =>
      '"' +
      String(x ?? '')
        .replace(/^[=+\-@\t\r]/, "'$&")
        .replaceAll('"', '""') +
      '"';
    const data = [
      ['Order', 'Date', 'Status', 'Payment', 'Total INR'],
      ...rows.map((o) => [
        o.number,
        o.createdAt,
        o.status,
        o.paymentStatus,
        o.total / 100,
      ]),
    ]
      .map((r) => r.map(cell).join(','))
      .join('\n');
    const url = URL.createObjectURL(new Blob([data], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'barathi-orders.csv';
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <>
      <PageHead
        title="Sales reports"
        description="Understand order value, revenue and top-selling products."
        action={
          <button
            className="btn"
            disabled={load.loading || !!load.error || !rows.length}
            onClick={csv}
          >
            <Download size={17} /> Export CSV
          </button>
        }
      />
      <State {...load} retry={load.reload}>
        <div className="panel toolbar">
          <Field
            label="Start date"
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
          <Field
            label="End date"
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </div>
        <div className="metric-grid">
          {[
            ['Orders', rows.length],
            ['Order value', money(sum(valid))],
            ['Collected revenue', money(sum(paid))],
            [
              'Delivered order value',
              money(sum(valid.filter((o) => o.status === 'DELIVERED'))),
            ],
          ].map(([label, value]) => (
            <div className="panel metric" key={label}>
              <small>{label}</small>
              <strong>{value}</strong>
            </div>
          ))}
        </div>
        <div className="dash-grid">
          <div className="panel stack">
            <h2>Collected revenue by order date</h2>
            {Object.entries(days)
              .sort()
              .map(([d, n]) => (
                <div className="bar-row" key={d}>
                  <small>{d}</small>
                  <div className="bar-track">
                    <div style={{ width: `${(n / max) * 100}%` }} />
                  </div>
                  <b>{money(n)}</b>
                </div>
              ))}
            {!Object.keys(days).length && (
              <Empty title="No collected revenue in this period" />
            )}
          </div>
          <div className="panel stack">
            <h2>Products and combos sold</h2>
            {Object.entries(products)
              .sort((a, b) => b[1] - a[1])
              .slice(0, 20)
              .map(([n, q]) => (
                <div className="dash-line" key={n}>
                  <b>{n}</b>
                  <strong>{q}</strong>
                </div>
              ))}
            {!Object.keys(products).length && (
              <Empty title="No sales in this period" />
            )}
          </div>
        </div>
      </State>
    </>
  );
}
export function Reports(props) {
  return (
    <div className="page-reports">
      <ReportsContent {...props} />
    </div>
  );
}
