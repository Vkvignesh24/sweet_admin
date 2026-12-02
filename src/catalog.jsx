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
} from './shared';
import { prepareImage } from './image-upload';
export function useCatalog() {
  return useLoad(() => api('/admin/catalog'));
}
export function PageHead({ title, description, action }) {
  return (
    <div className="page-head">
      <div>
        <div className="eyebrow">Store management</div>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}
export function Images({ value = [], onChange, multiple = true, onBusy }) {
  const [busy, setBusy] = useState(false),
    [err, setErr] = useState(''),
    [progress, setProgress] = useState('');
  const lock = useRef(false);
  async function upload(e) {
    const files = [...e.target.files].slice(
      0,
      multiple ? Math.max(0, 10 - value.length) : 1
    );
    e.target.value = '';
    if (!files.length || lock.current) return;
    lock.current = true;
    setBusy(true);
    onBusy?.(true);
    setErr('');
    const results = [],
      errors = [];
    try {
      for (const [i, file] of files.entries()) {
        setProgress(`${i + 1} of ${files.length}`);
        try {
          const form = new FormData();
          form.append('image', await prepareImage(file));
          results.push(
            (await api('/admin/upload', { method: 'POST', body: form })).url
          );
        } catch (e) {
          errors.push(`${file.name}: ${e.message}`);
        }
      }
      if (results.length) onChange(multiple ? [...value, ...results] : results);
      if (errors.length) setErr(errors.join('\n'));
    } finally {
      lock.current = false;
      setBusy(false);
      setProgress('');
      onBusy?.(false);
    }
  }
  return (
    <div className="stack">
      <div className="image-grid">
        {value.map((src, i) => (
          <div className="image-tile" key={src + i}>
            <Pic src={src} alt={'Image ' + (i + 1)} />
            <button
              type="button"
              disabled={busy}
              className="remove-image"
              aria-label="Remove image"
              onClick={() => onChange(value.filter((_, j) => j !== i))}
            >
              <Trash2 size={16} />
            </button>
            {i === 0 ? (
              <small>Main image</small>
            ) : (
              <button
                type="button"
                disabled={busy}
                className="make-main"
                onClick={() =>
                  onChange([src, ...value.filter((_, j) => j !== i)])
                }
              >
                Make main
              </button>
            )}
          </div>
        ))}
      </div>
      {(multiple ? value.length < 10 : true) && (
        <label className={'upload ' + (busy ? 'upload-busy' : '')}>
          <ImagePlus size={26} />
          <b>
            {busy
              ? 'Uploading ' + progress + '…'
              : value.length && !multiple
                ? 'Replace image'
                : 'Click to upload image' + (multiple ? 's' : '')}
          </b>
          <small>JPEG, PNG, WebP · automatic photo optimization</small>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple={multiple}
            disabled={busy}
            onChange={upload}
          />
        </label>
      )}
      {err && (
        <div className="error-box upload-errors" role="alert">
          {err}
        </div>
      )}
    </div>
  );
}
export function StatusField({ value, onChange }) {
  return (
    <Field label="Status">
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {['draft', 'active', 'inactive', 'archived'].map((s) => (
          <option key={s} value={s}>
            {s[0].toUpperCase() + s.slice(1)}
          </option>
        ))}
      </select>
    </Field>
  );
}
export function Flags({ form, update }) {
  return (
    <div className="stack">
      {[
        ['featured', 'Featured on homepage'],
        ['bestSeller', 'Best seller'],
        ['newArrival', 'New arrival'],
      ].map(([k, l]) => (
        <label className="row" key={k}>
          <input
            type="checkbox"
            checked={!!form[k]}
            onChange={(e) => update(k, e.target.checked)}
          />
          {l}
        </label>
      ))}
    </div>
  );
}
export function SearchBar({ value, onChange, children }) {
  return (
    <div className="toolbar">
      <div className="searchbox">
        <Search size={19} />
        <input
          aria-label="Search records"
          placeholder="Search…"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
      {children}
    </div>
  );
}
export const common = {
  name: '',
  slug: '',
  category: '',
  description: '',
  short: '',
  images: [],
  status: 'draft',
  featured: false,
  bestSeller: false,
  newArrival: false,
};
export const freshVariant = () => ({
  sku: '',
  weight: '',
  price: '',
  regular: '',
  stock: 0,
  threshold: 5,
  active: true,
});
export function BaseFields({ form, update, categories }) {
  return (
    <>
      <Field
        label="Product name *"
        required
        value={form.name}
        onChange={(e) => update('name', e.target.value)}
      />
      <Field
        label="URL slug (optional)"
        value={form.slug}
        placeholder="Generated from name"
        onChange={(e) => update('slug', e.target.value)}
      />
      <Field label="Category *">
        <select
          required
          value={form.category}
          onChange={(e) => update('category', e.target.value)}
        >
          <option value="">Choose category</option>
          {categories.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name} ({c.status})
            </option>
          ))}
        </select>
      </Field>
      <Field
        label="Short description"
        value={form.short}
        onChange={(e) => update('short', e.target.value)}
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
  );
}
