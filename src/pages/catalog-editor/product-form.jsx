import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Save } from 'lucide-react';
import { api, Field, paise } from '../../shared';
import { Images, PageHead, StatusField } from '../../catalog';

const blankPack = () => ({ weight: '', price: '', stock: '' });

export function ProductForm({ product, categories }) {
  const navigate = useNavigate();
  const [name, setName] = useState(product?.name || '');
  const [category, setCategory] = useState(product?.category || '');
  const [images, setImages] = useState(product?.images || []);
  const [status, setStatus] = useState(product?.status || 'active');
  const [packs, setPacks] = useState(() =>
    product?.variants?.length
      ? product.variants.map((v) => ({
          ...v,
          price: v.price / 100,
          originalStock: v.stock,
          originalPrice: v.price,
        }))
      : [blankPack()]
  );
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const choices = categories.filter(
    (c) => c.status === 'active' || c._id === product?.category
  );
  function changePack(index, field, value) {
    setPacks((rows) =>
      rows.map((row, i) => (i === index ? { ...row, [field]: value } : row))
    );
  }
  async function save(event) {
    event.preventDefault();
    if (saving || uploading) return;
    setSaving(true);
    setError('');
    try {
      const variants = packs.map((pack) => {
        const stock = Number(pack.stock);
        const price = paise(pack.price);
        const row = { weight: pack.weight.trim() || '1 pack', price, stock };
        if (pack._id) {
          Object.assign(row, {
            _id: pack._id,
            active: pack.active,
            sku: pack.sku,
            threshold: pack.threshold,
            regular:
              pack.regular > pack.originalPrice
                ? Math.max(pack.regular, price)
                : price,
          });
          if (stock !== pack.originalStock)
            row.expectedStock = pack.originalStock;
        }
        return row;
      });
      await api('/admin/products' + (product ? '/' + product._id : ''), {
        method: product ? 'PUT' : 'POST',
        body: {
          name,
          category,
          images,
          status,
          variants,
          ...(product ? { slug: product.slug } : {}),
        },
      });
      navigate('/admin/products', { state: { savedName: name.trim() } });
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }
  return (
    <>
      <PageHead title={product ? 'Edit product' : 'Add product'} />
      <form className="panel stack simple-product-form" onSubmit={save}>
        <div className="form-grid">
          <Field
            label="Product name"
            value={name}
            required
            maxLength={150}
            onChange={(e) => setName(e.target.value)}
          />
          <Field label="Category">
            <select
              aria-label="Category"
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">Choose category</option>
              {choices.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
        </div>
        {!choices.length && (
          <Link className="text-link" to="/admin/categories/new">
            Create a category
          </Link>
        )}
        {packs.map((pack, i) => (
          <div key={pack._id || i} className="stack">
            {packs.length > 1 && <b>Pack {i + 1}</b>}
            <div className="form-grid">
              <Field
                label="Pack size (optional)"
                placeholder="e.g. 250 g"
                value={pack.weight}
                maxLength={80}
                onChange={(e) => changePack(i, 'weight', e.target.value)}
              />
              <Field
                label="Price (₹)"
                type="number"
                step="0.01"
                min="0.01"
                max="1000000"
                required
                value={pack.price}
                onChange={(e) => changePack(i, 'price', e.target.value)}
              />
              <Field
                label="Stock quantity"
                type="number"
                min="0"
                max="1000000"
                step="1"
                required
                value={pack.stock}
                onChange={(e) => changePack(i, 'stock', e.target.value)}
              />
            </div>
            {pack.stock !== '' && (
              <small>
                {Number(pack.stock) > 0 && pack.active !== false
                  ? 'Available'
                  : 'Unavailable'}
              </small>
            )}
            {pack._id && pack.active === false && (
              <label>
                <input
                  type="checkbox"
                  checked={false}
                  onChange={() => changePack(i, 'active', true)}
                />{' '}
                Enable this pack
              </label>
            )}
            {!pack._id && packs.length > 1 && (
              <button
                type="button"
                className="link-button"
                onClick={() =>
                  setPacks((rows) => rows.filter((_, j) => j !== i))
                }
              >
                Remove pack
              </button>
            )}
          </div>
        ))}
        <button
          className="link-button pack-add"
          type="button"
          onClick={() => setPacks((rows) => [...rows, blankPack()])}
        >
          + Add another pack size
        </button>
        <div className="stack">
          <b>Product photo (optional)</b>
          <Images
            value={images}
            onChange={setImages}
            onBusy={setUploading}
            multiple={images.length > 1}
          />
        </div>
        {product && <StatusField value={status} onChange={setStatus} />}
        {error && (
          <div className="error-box" role="alert">
            {error}
          </div>
        )}
        <div className="row">
          <button
            className="btn"
            disabled={saving || uploading || !choices.length}
          >
            <Save size={16} />
            {saving ? 'Saving…' : 'Save product'}
          </button>
          <Link className="btn outline" to="/admin/products">
            Cancel
          </Link>
        </div>
      </form>
    </>
  );
}
