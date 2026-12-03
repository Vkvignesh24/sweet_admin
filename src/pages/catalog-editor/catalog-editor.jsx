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
import {
  useCatalog,
  PageHead,
  Images,
  StatusField,
  common,
  BaseFields,
  SearchBar,
} from '../../catalog.jsx';
import './catalog-editor.css';
import { ProductForm } from './product-form';
import { availablePacks } from '../../order-utils.js';
function EditPageContent({ type }) {
  const { id } = useParams(),
    load = useCatalog();
  const initial =
    id === 'new' ? null : load.data?.[type].find((x) => x._id === id);
  return (
    <State {...load} retry={load.reload}>
      {load.data && (id === 'new' || initial) ? (
        type === 'products' ? (
          <ProductForm
            key={id}
            product={initial}
            categories={load.data.categories}
          />
        ) : (
          <Editor
            key={type + id}
            type={type}
            initial={initial}
            data={load.data}
          />
        )
      ) : (
        <Empty title="Record not found" />
      )}
    </State>
  );
}
function Editor({ type, initial, data }) {
  const nav = useNavigate(),
    isCombo = type === 'combos',
    isCat = type === 'categories';
  const [form, setForm] = useState(() =>
    initial
      ? {
          ...common,
          ...initial,
          ...(isCombo
            ? {
                price: initial.price / 100,
                start: initial.start?.slice(0, 10) || '',
                end: initial.end?.slice(0, 10) || '',
                parts: initial.parts.map((x) => ({
                  variant: x.variant,
                  quantity: x.quantity,
                })),
              }
            : {}),
        }
      : isCat
        ? {
            name: '',
            slug: '',
            description: '',
            image: '',
            status: 'active',
            sort: 0,
            home: true,
            navigation: true,
          }
        : { ...common, sku: '', price: '', parts: [], start: '', end: '' }
  );
  const [busy, setBusy] = useState(false),
    [err, setErr] = useState(''),
    [search, setSearch] = useState(''),
    [filter, setFilter] = useState(''),
    [uploading, setUploading] = useState(false);
  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const variants = data.products.flatMap((p) =>
    p.variants.map((v) => ({
      ...v,
      name: p.name,
      category: p.categoryName,
      image: p.images?.[0],
      productStatus: p.status,
      categoryActive: data.categories.some(
        (c) => String(c._id) === String(p.category) && c.status === 'active'
      ),
    }))
  );
  const selected = (form.parts || []).map((p) => ({
    ...p,
    ...variants.find((v) => v._id === p.variant),
  }));
  const total = selected.reduce((n, p) => n + (p.price || 0) * p.quantity, 0),
    stock = availablePacks(selected);
  async function submit(e) {
    e.preventDefault();
    if (busy || uploading) return;
    setErr('');
    if (
      isCombo &&
      (selected.length < 2 ||
        selected.some(
          (p) =>
            !p._id ||
            !p.active ||
            !Number.isInteger(p.quantity) ||
            p.quantity < 1
        ) ||
        paise(form.price) > total)
    ) {
      setErr(
        'Choose at least two active priced variants, valid quantities and a price no higher than the individual total.'
      );
      return;
    }
    setBusy(true);
    try {
      let body = { ...form };
      if (isCombo)
        body = {
          ...body,
          price: paise(form.price),
          parts: form.parts.map((p) => ({
            variant: p.variant,
            quantity: Number(p.quantity),
          })),
        };
      else body.sort = Number(body.sort);
      await api('/admin/' + type + (initial ? '/' + initial._id : ''), {
        method: initial ? 'PUT' : 'POST',
        body,
      });
      nav('/admin/' + type);
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Link className="back" to={'/admin/' + type}>
        <ArrowLeft size={16} /> Back to {type}
      </Link>
      <PageHead
        title={`${initial ? 'Edit' : 'Create'} ${isCat ? 'category' : isCombo ? 'combo pack' : 'product'}`}
      />
      <form onSubmit={submit} className="editor-grid">
        <div className="stack">
          <section className="panel stack">
            <h2>Basic information</h2>
            <div className="form-grid">
              {isCat ? (
                <>
                  <Field
                    label="Category name *"
                    required
                    value={form.name}
                    onChange={(e) => update('name', e.target.value)}
                  />
                  <details className="full">
                    <summary>Category settings</summary>{' '}
                    <Field
                      label="URL slug"
                      value={form.slug}
                      onChange={(e) => update('slug', e.target.value)}
                    />
                    <Field
                      label="Display order"
                      type="number"
                      min="0"
                      value={form.sort}
                      onChange={(e) => update('sort', e.target.value)}
                    />
                    <div className="full">
                      <Field label="Description">
                        <textarea
                          value={form.description}
                          onChange={(e) =>
                            update('description', e.target.value)
                          }
                        />
                      </Field>
                    </div>
                  </details>
                </>
              ) : (
                <BaseFields
                  form={form}
                  update={update}
                  categories={data.categories}
                />
              )}
            </div>
          </section>
          {isCombo && (
            <>
              <section className="panel stack">
                <h2>Choose included products</h2>
                <p>Choose at least two packs.</p>
                <SearchBar value={search} onChange={setSearch}>
                  <select
                    value={filter}
                    aria-label="Filter components"
                    onChange={(e) => setFilter(e.target.value)}
                  >
                    <option value="">All categories</option>
                    {data.categories.map((c) => (
                      <option key={c._id}>{c.name}</option>
                    ))}
                  </select>
                </SearchBar>
                <div className="component-list">
                  {variants
                    .filter(
                      (v) =>
                        (!filter || v.category === filter) &&
                        `${v.name} ${v.sku} ${v.weight}`
                          .toLowerCase()
                          .includes(search.toLowerCase())
                    )
                    .map((v) => (
                      <div className="component" key={v._id}>
                        <Pic src={v.image} alt="" />
                        <div>
                          <b>{v.name}</b>
                          <small>
                            {v.weight} · {money(v.price)} · {v.stock} in stock
                          </small>
                        </div>
                        <button
                          type="button"
                          className="btn outline small"
                          disabled={
                            !v.active ||
                            v.price <= 0 ||
                            v.productStatus !== 'active' ||
                            !v.categoryActive ||
                            form.parts.some((x) => x.variant === v._id)
                          }
                          onClick={() =>
                            update('parts', [
                              ...form.parts,
                              { variant: v._id, quantity: 1 },
                            ])
                          }
                        >
                          {form.parts.some((x) => x.variant === v._id)
                            ? 'Added'
                            : 'Add'}
                        </button>
                      </div>
                    ))}
                </div>
                <h3>Selected components ({selected.length})</h3>
                {!selected.length && (
                  <Empty title="Choose at least two variants" />
                )}
                {selected.map((p, i) => (
                  <div className="component" key={p.variant}>
                    <Pic src={p.image} alt="" />
                    <div>
                      <b>{p.name || 'Unavailable variant'}</b>
                      <small>
                        {p.weight} · {money(p.price)}
                      </small>
                    </div>
                    <input
                      aria-label={'Quantity for ' + p.name}
                      className="quantity-input"
                      type="number"
                      min="1"
                      max="100"
                      required
                      value={p.quantity}
                      onChange={(e) =>
                        update(
                          'parts',
                          form.parts.map((x, j) =>
                            j === i
                              ? { ...x, quantity: Number(e.target.value) }
                              : x
                          )
                        )
                      }
                    />
                    <button
                      type="button"
                      className="icon-btn"
                      aria-label="Remove component"
                      onClick={() =>
                        update(
                          'parts',
                          form.parts.filter((_, j) => j !== i)
                        )
                      }
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                ))}
              </section>
              <section className="panel stack">
                <h2>Combo pricing</h2>
                <div className="form-grid">
                  <Field
                    label="Combo selling price (₹) *"
                    type="number"
                    min=".01"
                    step=".01"
                    required
                    value={form.price}
                    onChange={(e) => update('price', e.target.value)}
                  />
                  <details>
                    <summary>Offer dates (optional)</summary>{' '}
                    <Field
                      label="Offer starts (optional)"
                      type="date"
                      value={form.start}
                      onChange={(e) => update('start', e.target.value)}
                    />
                    <Field
                      label="Offer ends (optional)"
                      type="date"
                      value={form.end}
                      onChange={(e) => update('end', e.target.value)}
                    />
                  </details>
                </div>
                <div className="summary-box stack">
                  <div className="row between">
                    Individual total <b>{money(total)}</b>
                  </div>
                  <div className="row between">
                    Savings{' '}
                    <b>{money(Math.max(0, total - paise(form.price)))}</b>
                  </div>
                  <div className="row between">
                    Available packs <strong className="price">{stock}</strong>
                  </div>
                  {paise(form.price) > total && (
                    <p className="error-text">
                      Combo price exceeds component total.
                    </p>
                  )}
                </div>
              </section>
            </>
          )}
        </div>
        <aside className="stack editor-side">
          <section className="panel stack">
            <h2>{isCat ? 'Category image' : 'Product images'}</h2>
            <Images
              onBusy={setUploading}
              multiple={!isCat}
              value={isCat ? [form.image].filter(Boolean) : form.images}
              onChange={(v) =>
                update(isCat ? 'image' : 'images', isCat ? v[0] || '' : v)
              }
            />
          </section>
          <section className="panel stack">
            <h2>Visibility</h2>
            <StatusField
              value={form.status}
              onChange={(v) => update('status', v)}
            />
            {isCat ? (
              <>
                {[
                  ['home', 'Show on homepage'],
                  ['navigation', 'Show in navigation'],
                ].map(([k, l]) => (
                  <label className="row" key={k}>
                    <input
                      type="checkbox"
                      checked={form[k]}
                      onChange={(e) => update(k, e.target.checked)}
                    />
                    {l}
                  </label>
                ))}
              </>
            ) : null}
          </section>
          {err && (
            <div className="error-box" role="alert">
              {err}
            </div>
          )}
          <button className="btn" disabled={busy || uploading}>
            <Save size={17} />{' '}
            {uploading
              ? 'Uploading images…'
              : busy
                ? 'Saving…'
                : 'Save ' +
                  (isCat ? 'category' : isCombo ? 'combo' : 'product')}
          </button>
          <Link className="btn outline" to={'/admin/' + type}>
            Cancel
          </Link>
        </aside>
      </form>
    </>
  );
}
export function EditPage(props) {
  return (
    <div className="page-catalog-editor">
      <EditPageContent {...props} />
    </div>
  );
}
