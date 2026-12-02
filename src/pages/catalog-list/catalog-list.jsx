import React, { useState, useRef } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Plus,
  Search,
  ImagePlus,
  Trash2,
  ArrowLeft,
  Save,
  Package,
  Boxes,
} from 'lucide-react';
import {
  api,
  Pic,
  Field,
  State,
  Empty,
  Status,
  money,
  paise,
  useLoad,
} from '../../shared';
import { prepareImage } from '../../image-upload';
import { useCatalog, PageHead, SearchBar } from '../../catalog.jsx';
import './catalog-list.css';
function CatalogListContent({ type = 'products' }) {
  const load = useCatalog(),
    [q, setQ] = useState(''),
    [status, setStatus] = useState(''),
    [cat, setCat] = useState(''),
    [page, setPage] = useState(1);
  const data = load.data?.[type] || [],
    title =
      type === 'products'
        ? 'Single products'
        : type === 'combos'
          ? 'Combo packs'
          : 'Categories',
    items = data.filter(
      (p) =>
        (!q ||
          `${p.name} ${p.slug} ${p.sku || ''} ${p.variants?.map((v) => v.sku).join(' ') || ''}`
            .toLowerCase()
            .includes(q.toLowerCase())) &&
        (!status || p.status === status) &&
        (!cat || String(p.category) === cat)
    );
  const count = Math.ceil(items.length / 10),
    current = Math.min(page, count || 1);
  return (
    <>
      <PageHead
        title={title}
        description={
          type === 'combos'
            ? 'Build curated packs from existing product variants.'
            : type === 'products'
              ? 'Manage products, variants, pricing and visibility.'
              : 'Organize your catalog and storefront navigation.'
        }
        action={
          <Link className="btn" to={`/admin/${type}/new`}>
            <Plus size={18} />{' '}
            {type === 'products'
              ? 'Add product'
              : type === 'combos'
                ? 'Create combo'
                : 'Add category'}
          </Link>
        }
      />
      <State {...load} retry={load.reload}>
        <div className="panel stack">
          <SearchBar
            value={q}
            onChange={(v) => {
              setQ(v);
              setPage(1);
            }}
          >
            <select
              aria-label="Filter status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All statuses</option>
              {['active', 'draft', 'inactive', 'archived'].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            {type !== 'categories' && (
              <select
                aria-label="Filter category"
                value={cat}
                onChange={(e) => {
                  setCat(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All categories</option>
                {load.data?.categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}
          </SearchBar>
          {!items.length ? (
            <Empty
              title={`No ${title.toLowerCase()} found`}
              text="Create a new record or change the filters."
            />
          ) : (
            <div className="responsive-table">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    {type !== 'categories' && (
                      <>
                        <th>Category</th>
                        <th>Price</th>
                        <th>Stock</th>
                      </>
                    )}
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {items.slice((current - 1) * 10, current * 10).map((p) => (
                    <tr key={p._id}>
                      <td data-label="Name">
                        <div className="table-product">
                          <Pic src={p.images?.[0] || p.image} alt={p.name} />
                          <div>
                            <b>{p.name}</b>
                            <small>
                              {type === 'products'
                                ? `${p.variants.length} variants`
                                : type === 'combos'
                                  ? `${p.parts.length} components`
                                  : p.slug}
                            </small>
                          </div>
                        </div>
                      </td>
                      {type !== 'categories' && (
                        <>
                          <td data-label="Category">{p.categoryName || '—'}</td>
                          <td data-label="Price">
                            {p.price > 0 ? money(p.price) : 'Not set'}
                            {p.pricingWarning && (
                              <small className="error-text">
                                Review combo price
                              </small>
                            )}
                          </td>
                          <td data-label="Stock">
                            {p.stock}
                            {p.stock === 0 && (
                              <small className="error-text">
                                {' '}
                                · Out of stock
                              </small>
                            )}
                          </td>
                        </>
                      )}
                      <td data-label="Status">
                        <Status value={p.status} />
                      </td>
                      <td data-label="Action">
                        <Link
                          className="btn outline small"
                          to={`/admin/${type}/${p._id}`}
                        >
                          Edit
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className="row between">
            <small>{items.length} records</small>
            <div className="row">
              <button
                className="btn outline small"
                disabled={current <= 1}
                onClick={() => setPage(current - 1)}
              >
                Previous
              </button>
              <small>
                {current} / {count || 1}
              </small>
              <button
                className="btn outline small"
                disabled={current >= count}
                onClick={() => setPage(current + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </State>
    </>
  );
}
export function CatalogList(props) {
  return (
    <div className="page-catalog-list">
      <CatalogListContent {...props} />
    </div>
  );
}
