import React, { useState } from 'react';
import { Plus, Trash2, Save } from 'lucide-react';
import { PageHead, Images } from '../../catalog';
import { Modal } from '../../operations';
import {
  api,
  Field,
  State,
  Empty,
  Status,
  money,
  paise,
  date,
  useLoad,
} from '../../shared';
import { blank } from '../../settings.jsx';
import './coupons.css';
function CouponsContent() {
  const load = useLoad(() => api('/admin/coupons')),
    [form, setForm] = useState(null),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  const update = (k, v) => setForm((x) => ({ ...x, [k]: v }));
  const open = (c) => {
    setError('');
    setForm(
      c
        ? {
            ...c,
            value: c.type === 'fixed' ? c.value / 100 : c.value,
            minimum: c.minimum / 100,
            maximum: c.maximum / 100,
            start: c.start?.slice(0, 10) || '',
            end: c.end?.slice(0, 10) || '',
          }
        : { ...blank }
    );
  };
  return (
    <>
      <PageHead
        title="Coupons"
        description="Create store-wide percentage or fixed discounts."
        action={
          <button className="btn" onClick={() => open()}>
            <Plus size={18} /> Create coupon
          </button>
        }
      />
      <State {...load} retry={load.reload}>
        <div className="panel stack">
          {!load.data?.length && <Empty title="No coupons yet" />}
          {load.data?.map((c) => (
            <div className="dash-line" key={c._id}>
              <div className="grow">
                <b>{c.code}</b>
                <small>
                  {c.type === 'percent' ? `${c.value}%` : money(c.value)} ·{' '}
                  {c.used} uses{c.limit ? ` / ${c.limit}` : ''}
                </small>
              </div>
              <Status value={c.active ? 'active' : 'inactive'} />
              <button className="btn outline small" onClick={() => open(c)}>
                Edit
              </button>
            </div>
          ))}
        </div>
      </State>
      {form && (
        <Modal
          title={form._id ? 'Edit coupon' : 'Create coupon'}
          close={() => setForm(null)}
          busy={busy}
        >
          <form
            className="stack"
            onSubmit={async (e) => {
              e.preventDefault();
              if (busy) return;
              setBusy(true);
              setError('');
              try {
                await api('/admin/coupons' + (form._id ? '/' + form._id : ''), {
                  method: form._id ? 'PUT' : 'POST',
                  body: {
                    ...form,
                    value:
                      form.type === 'fixed'
                        ? paise(form.value)
                        : Number(form.value),
                    minimum: paise(form.minimum),
                    maximum: paise(form.maximum),
                    limit: Number(form.limit),
                  },
                });
                setForm(null);
                load.reload();
              } catch (e) {
                setError(e.message);
              } finally {
                setBusy(false);
              }
            }}
          >
            <Field
              label="Coupon code"
              required
              value={form.code}
              onChange={(e) => update('code', e.target.value)}
            />
            <Field label="Discount type">
              <select
                value={form.type}
                onChange={(e) => update('type', e.target.value)}
              >
                <option value="percent">Percentage</option>
                <option value="fixed">Fixed amount</option>
              </select>
            </Field>
            <div className="form-grid">
              {[
                [
                  'value',
                  form.type === 'percent' ? 'Discount %' : 'Discount (₹)',
                ],
                ['minimum', 'Minimum subtotal (₹)'],
                ['maximum', 'Max discount (₹; 0 = unlimited)'],
                ['limit', 'Total uses (0 = unlimited)'],
              ].map(([k, l]) => (
                <Field
                  key={k}
                  label={l}
                  type="number"
                  min={
                    k === 'value'
                      ? form.type === 'percent'
                        ? '1'
                        : '.01'
                      : '0'
                  }
                  max={
                    k === 'value' && form.type === 'percent' ? 100 : undefined
                  }
                  step={
                    k === 'limit' || (k === 'value' && form.type === 'percent')
                      ? '1'
                      : '.01'
                  }
                  required
                  value={form[k]}
                  onChange={(e) => update(k, e.target.value)}
                />
              ))}
              <Field
                label="Start date"
                type="date"
                value={form.start}
                onChange={(e) => update('start', e.target.value)}
              />
              <Field
                label="End date"
                type="date"
                value={form.end}
                onChange={(e) => update('end', e.target.value)}
              />
            </div>
            <label className="row">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => update('active', e.target.checked)}
              />{' '}
              Active
            </label>
            {error && <div className="error-box">{error}</div>}
            <button className="btn" disabled={busy}>
              Save coupon
            </button>
          </form>
        </Modal>
      )}
    </>
  );
}
export function Coupons(props) {
  return (
    <div className="page-coupons">
      <CouponsContent {...props} />
    </div>
  );
}
