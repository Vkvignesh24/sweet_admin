import React from 'react';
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
  ArrowRight,
  Plus,
  RefreshCw,
  ChartNoAxesCombined,
} from 'lucide-react';
import { api, money, date, State, Empty, Status, useLoad } from '../../shared';
import { PageHead } from '../../catalog';
import './dashboard.css';

function Metric({ icon: Icon, label, value, tone, detail, to }) {
  return (
    <Link to={to} className="panel overview-metric">
      <div className="row between">
        <span className={'metric-icon ' + tone}>
          <Icon size={21} />
        </span>
        <ArrowRight size={15} className="metric-arrow" />
      </div>
      <small>{label}</small>
      <strong>{value}</strong>
      <small>{detail}</small>
    </Link>
  );
}
export function Dashboard() {
  const load = useLoad(() => api('/admin/dashboard')),
    d = load.data;
  const states = d
    ? [
        ['PLACED', 'New orders', d.placed],
        ['CONFIRMED', 'Confirmed', d.confirmed],
        ['DELIVERED', 'Delivered', d.delivered],
        ['CANCELLED', 'Cancelled', d.cancelled],
      ]
    : [];
  return (
    <div className="page-dashboard">
      <PageHead
        title="Overview"
        description="Monitor your store and take care of everyday operations."
        action={
          <button
            className="btn outline"
            disabled={load.loading}
            onClick={load.reload}
          >
            <RefreshCw size={16} className={load.loading ? 'spin' : ''} />{' '}
            Refresh
          </button>
        }
      />
      <div className="dashboard-welcome">
        <div>
          <div className="eyebrow">Store operations</div>
          <h2>Today's workspace</h2>
          <p>Add a new product or review orders awaiting confirmation.</p>
        </div>
        <div className="row">
          <Link className="btn" to="/admin/products/new">
            <Plus size={17} /> Add product
          </Link>
          <Link className="btn outline" to="/admin/orders">
            Review orders <ArrowRight size={16} />
          </Link>
        </div>
      </div>
      <State {...load} retry={load.reload}>
        {d && (
          <>
            <div className="overview-metrics">
              <Metric
                icon={Wallet}
                label="Revenue collected"
                value={money(d.revenue)}
                detail="Paid, non-cancelled orders"
                tone="sage"
                to="/admin/reports"
              />
              <Metric
                icon={ShoppingBag}
                label="Total orders"
                value={d.total}
                detail="All order statuses"
                tone="peach"
                to="/admin/orders"
              />
              <Metric
                icon={Clock}
                label="Awaiting confirmation"
                value={d.placed}
                detail="New orders to review"
                tone="sand"
                to="/admin/orders?status=PLACED"
              />
              <Metric
                icon={AlertTriangle}
                label="Low-stock variants"
                value={d.low.length}
                detail="At or below threshold"
                tone="lavender"
                to="/admin/inventory?stock=low"
              />
            </div>
            <div className="overview-work">
              <section className="panel stack">
                <div className="row between">
                  <div>
                    <h2>Order overview</h2>
                    <small>All-time order status distribution</small>
                  </div>
                  <ShoppingBag size={21} />
                </div>
                <div
                  className="pipeline-bar"
                  aria-label="Order status distribution"
                >
                  {states.map(([key, label, n]) =>
                    n > 0 ? (
                      <div
                        key={key}
                        className={'segment ' + key.toLowerCase()}
                        style={{ flex: n }}
                        title={`${label}: ${n}`}
                      />
                    ) : null
                  )}
                </div>
                <div className="pipeline-list">
                  {states.map(([key, label, n]) => (
                    <Link key={key} to={'/admin/orders?status=' + key}>
                      <span className={'pipeline-dot ' + key.toLowerCase()} />
                      <span>{label}</span>
                      <b>{n}</b>
                      <ArrowRight size={14} />
                    </Link>
                  ))}
                </div>
                <div className="row between overview-total">
                  <span>Non-cancelled order value</span>
                  <b>{money(d.orderValue)}</b>
                </div>
              </section>
              <section className="panel stack">
                <div className="row between">
                  <div>
                    <h2>Catalog & customers</h2>
                    <small>Your current store records</small>
                  </div>
                  <Layers size={21} />
                </div>
                <div className="catalog-overview">
                  {[
                    [Package, 'Single products', d.products, 'products'],
                    [Boxes, 'Combo packs', d.combos, 'combos'],
                    [Layers, 'Categories', d.categories, 'categories'],
                    [Users, 'Customers', d.customers, 'customers'],
                  ].map(([Icon, label, n, path]) => (
                    <Link to={'/admin/' + path} key={path}>
                      <Icon size={19} />
                      <span>{label}</span>
                      <strong>{n}</strong>
                    </Link>
                  ))}
                </div>
                <Link className="text-link" to="/admin/reports">
                  <ChartNoAxesCombined size={16} /> View sales reports{' '}
                  <ArrowRight size={15} />
                </Link>
              </section>
            </div>
            <div className="overview-work">
              <section className="panel stack">
                <div className="row between">
                  <h2>Recent orders</h2>
                  <Link className="text-link" to="/admin/orders">
                    View all <ArrowRight size={15} />
                  </Link>
                </div>
                {d.recent.length ? (
                  <div className="recent-list">
                    {d.recent.map((o) => (
                      <Link
                        to={'/admin/orders?order=' + encodeURIComponent(o._id)}
                        key={o._id}
                        className="recent-order"
                      >
                        <div>
                          <b>{o.number}</b>
                          <small>
                            {o.customer?.name || 'Customer'} ·{' '}
                            {date(o.createdAt)}
                          </small>
                        </div>
                        <Status value={o.status} />
                        <b>{money(o.total)}</b>
                        <ArrowRight size={14} />
                      </Link>
                    ))}
                  </div>
                ) : (
                  <Empty
                    title="No orders yet"
                    text="New orders will appear here automatically."
                  />
                )}
              </section>
              <section className="panel stack">
                <div className="row between">
                  <h2>Stock attention</h2>
                  <AlertTriangle size={21} color="#9a632c" />
                </div>
                {d.low.length ? (
                  d.low.slice(0, 6).map((v) => (
                    <div className="dash-line" key={v._id}>
                      <div>
                        <b>{v.name}</b>
                        <small>
                          {v.weight} · {v.sku}
                        </small>
                      </div>
                      <strong className="stock-count">{v.stock} left</strong>
                    </div>
                  ))
                ) : (
                  <Empty
                    title="Stock looks good"
                    text="No low-stock alerts right now."
                  />
                )}
                <Link className="btn outline" to="/admin/inventory">
                  Manage inventory <ArrowRight size={15} />
                </Link>
              </section>
            </div>
          </>
        )}
      </State>
    </div>
  );
}
