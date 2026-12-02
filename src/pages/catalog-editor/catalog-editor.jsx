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
  Flags,
  common,
  freshVariant,
  BaseFields,
  SearchBar,
} from '../../catalog.jsx';
import './catalog-editor.css';
import { availablePacks } from '../../order-utils.js';
function EditPageContent({ type }) {
  const { id } = useParams(),
    load = useCatalog();
  const initial =
    id === 'new' ? null : load.data?.[type].find((x) => x._id === id);
  return (
    <State {...load} retry={load.reload}>
      {load.data && (id === 'new' || initial) ? (
        <Editor
          key={type + id}
          type={type}
          initial={initial}
          data={load.data}
        />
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
          ingredients: '',
          nutrition: '',
          allergens: '',
          shelfLife: '',
          storage: '',
          label: '',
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
            : type === 'products'
              ? {
                  variants: initial.variants.map((v) => ({
                    ...v,
                    price: v.price / 100,
                    regular: (v.regular ?? v.price) / 100,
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
            status: 'draft',
            sort: 0,
            home: true,
            navigation: true,
          }
        : isCombo
          ? { ...common, sku: '', price: '', parts: [], start: '', end: '' }
          : {
              ...common,
              ingredients: '',
              nutrition: '',
              allergens: '',
              shelfLife: '',
              storage: '',
              label: '',
              variants: [],
            }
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
    if (
      !isCat &&
      !isCombo &&
      form.variants.some((v) => paise(v.regular || v.price) < paise(v.price))
    ) {
      setErr('Regular price must be at least the selling price.');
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
      else if (!isCat)
        body = {
          ...body,
          variants: form.variants.map((v) => ({
            ...v,
            price: paise(v.price),
            regular: paise(v.regular || v.price),
            stock: Number(v.stock),
            threshold: Number(v.threshold),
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
  const variantUpdate = (i, k, v) =>
    update(
      'variants',
      form.variants.map((x, j) => (i === j ? { ...x, [k]: v } : x))
    );
  return (
    <>
      <Link className="back" to={'/admin/' + type}>
        <ArrowLeft size={16} /> Back to {type}
      </Link>
      <PageHead
        title={`${initial ? 'Edit' : 'Create'} ${isCat ? 'category' : isCombo ? 'combo pack' : 'product'}`}
        description="Update catalog information and publish when ready."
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
                        onChange={(e) => update('description', e.target.value)}
                      />
                    </Field>
                  </div>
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
          {!isCat && !isCombo && (
            <>
              <section className="panel stack">
                <div className="row between">
                  <h2>Variants & pricing</h2>
                  <button
                    type="button"
                    className="btn outline small"
                    onClick={() =>
                      update('variants', [...form.variants, freshVariant()])
                    }
                  >
                    <Plus size={15} /> Add variant
                  </button>
                </div>
                {!form.variants.length && (
                  <div className="notice">
                    This product is visible without a price. Select Add variant
                    to enter its pack size, price and available stock. You can
                    save images and descriptions first.
                  </div>
                )}
                {form.variants.map((v, i) => (
                  <div className="variant-editor" key={v._id || i}>
                    <div className="row between">
                      <b>Variant {i + 1}</b>
                      {!v._id && (
                        <button
                          type="button"
                          className="icon-btn"
                          aria-label="Remove variant"
                          onClick={() =>
                            update(
                              'variants',
                              form.variants.filter((_, j) => j !== i)
                            )
                          }
                        >
                          <Trash2 size={18} />
                        </button>
                      )}
                    </div>
                    <div className="form-grid">
                      {[
                        ['sku', 'SKU (auto-generated if blank)', 'text'],
                        ['weight', 'Weight / size', 'text'],
                        ['price', 'Selling price (₹)', 'number'],
                        ['regular', 'Regular price (₹)', 'number'],
                        ['stock', 'Stock', 'number'],
                        ['threshold', 'Low stock threshold', 'number'],
                      ].map(([k, l, t]) => (
                        <Field
                          key={k}
                          label={l}
                          value={v[k]}
                          type={t}
                          min={
                            t === 'number'
                              ? k === 'price'
                                ? '.01'
                                : '0'
                              : undefined
                          }
                          step={['price', 'regular'].includes(k) ? '.01' : '1'}
                          required={!['regular', 'sku'].includes(k)}
                          disabled={k === 'stock' && !!v._id}
                          onChange={(e) => variantUpdate(i, k, e.target.value)}
                        />
                      ))}
                    </div>
                    {v._id && (
                      <small>
                        Use Inventory to adjust existing stock safely.
                      </small>
                    )}
                    <label className="row">
                      <input
                        type="checkbox"
                        checked={v.active}
                        onChange={(e) =>
                          variantUpdate(i, 'active', e.target.checked)
                        }
                      />{' '}
                      Variant is active
                    </label>
                  </div>
                ))}
              </section>
              <section className="panel stack">
                <h2>Food information</h2>
                <p>
                  Enter verified ingredients, allergens and shelf-life
                  information before publishing.
                </p>
                {[
                  ['ingredients', 'Ingredients'],
                  ['nutrition', 'Nutritional information'],
                  ['allergens', 'Allergens'],
                  ['shelfLife', 'Shelf life'],
                  ['storage', 'Storage instructions'],
                  ['label', 'Food label / registration information'],
                ].map(([k, l]) => (
                  <Field key={k} label={l}>
                    <textarea
                      value={form[k] || ''}
                      onChange={(e) => update(k, e.target.value)}
                    />
                  </Field>
                ))}
              </section>
            </>
          )}
          {isCombo && (
            <>
              <section className="panel stack">
                <h2>Choose included products</h2>
                <p>
                  Select variants across any categories. Stock is shared with
                  individual sales.
                </p>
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
                    label="Combo SKU *"
                    required
                    value={form.sku}
                    onChange={(e) => update('sku', e.target.value)}
                  />
                  <Field
                    label="Combo selling price (₹) *"
                    type="number"
                    min=".01"
                    step=".01"
                    required
                    value={form.price}
                    onChange={(e) => update('price', e.target.value)}
                  />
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
            ) : (
              <Flags form={form} update={update} />
            )}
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
