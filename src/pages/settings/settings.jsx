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
import { policyNames } from '../../settings.jsx';
import './settings.css';
function SettingsContent() {
  const load = useLoad(() => api('/admin/settings'));
  return (
    <>
      <PageHead
        title="Store settings"
        description="Manage homepage content, contact information, checkout charges and policies."
      />
      <State {...load} retry={load.reload}>
        {load.data && <SettingsForm data={load.data} />}
      </State>
    </>
  );
}
function SettingsForm({ data }) {
  const [f, setF] = useState({
      ...data,
      shipping: data.shipping / 100,
      freeShipping: data.freeShipping / 100,
    }),
    [msg, setMsg] = useState(''),
    [err, setErr] = useState(''),
    [busy, setBusy] = useState(false),
    [uploads, setUploads] = useState(0);
  const uploadState = (v) => setUploads((n) => Math.max(0, n + (v ? 1 : -1)));
  const update = (k, v) => setF((x) => ({ ...x, [k]: v }));
  return (
    <form
      className="stack"
      onSubmit={async (e) => {
        e.preventDefault();
        if (busy || uploads) return;
        setMsg('');
        setErr('');
        setBusy(true);
        try {
          await api('/admin/settings', {
            method: 'PUT',
            body: {
              ...f,
              shipping: paise(f.shipping),
              freeShipping: paise(f.freeShipping),
            },
          });
          setMsg('Store settings published.');
        } catch (e) {
          setErr(e.message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className="settings-jump" aria-label="Settings sections">
        {[
          ['business', 'Business'],
          ['homepage', 'Homepage'],
          ['faq', 'FAQs'],
          ['policies', 'Policies'],
        ].map(([id, label]) => (
          <button
            type="button"
            className="btn outline small"
            key={id}
            onClick={() =>
              document
                .getElementById('settings-' + id)
                ?.scrollIntoView({ block: 'start' })
            }
          >
            {label}
          </button>
        ))}
      </div>
      <div className="panel stack" id="settings-business">
        <h2>Business & checkout</h2>
        <div className="form-grid">
          {[
            ['email', 'Contact email', 'email'],
            ['phone', 'Phone number', 'tel'],
            ['whatsapp', 'WhatsApp (country code)', 'tel'],
            ['address', 'Business address', 'text'],
            ['shipping', 'Delivery charge (₹)', 'number'],
            [
              'freeShipping',
              'Free delivery threshold (₹; 0 disables)',
              'number',
            ],
          ].map(([k, l, t]) => (
            <Field
              key={k}
              label={l}
              type={t}
              min={t === 'number' ? '0' : undefined}
              step={t === 'number' ? '.01' : undefined}
              value={f[k] || ''}
              onChange={(e) => update(k, e.target.value)}
            />
          ))}
        </div>
        <p>Payment method: Cash on delivery. Delivery is managed externally.</p>
      </div>
      <div className="panel stack" id="settings-homepage">
        <h2>Homepage content</h2>
        {[
          ['announcement', 'Announcement'],
          ['heroTitle', 'Hero title'],
          ['heroText', 'Hero description'],
          ['storyTitle', 'Story title'],
          ['storyText', 'Brand story'],
        ].map(([k, l]) => (
          <Field key={k} label={l}>
            <textarea
              value={f[k] || ''}
              onChange={(e) => update(k, e.target.value)}
            />
          </Field>
        ))}
        <div className="form-grid">
          <div className="stack">
            <h3>Hero image</h3>
            <Images
              onBusy={uploadState}
              multiple={false}
              value={[f.heroImage].filter(Boolean)}
              onChange={(v) => update('heroImage', v[0] || '')}
            />
          </div>
          <div className="stack">
            <h3>Story image</h3>
            <Images
              onBusy={uploadState}
              multiple={false}
              value={[f.storyImage].filter(Boolean)}
              onChange={(v) => update('storyImage', v[0] || '')}
            />
          </div>
        </div>
      </div>
      <div className="panel stack" id="settings-faq">
        <div className="row between">
          <h2>Frequently asked questions</h2>
          <button
            className="btn outline small"
            type="button"
            onClick={() =>
              update('faq', [...(f.faq || []), { question: '', answer: '' }])
            }
          >
            <Plus size={17} /> Add question
          </button>
        </div>
        {f.faq?.map((x, i) => (
          <div className="variant-editor stack" key={i}>
            <Field
              label="Question"
              value={x.question}
              required
              onChange={(e) =>
                update(
                  'faq',
                  f.faq.map((r, j) =>
                    j === i ? { ...r, question: e.target.value } : r
                  )
                )
              }
            />
            <Field label="Answer">
              <textarea
                required
                value={x.answer}
                onChange={(e) =>
                  update(
                    'faq',
                    f.faq.map((r, j) =>
                      j === i ? { ...r, answer: e.target.value } : r
                    )
                  )
                }
              />
            </Field>
            <button
              className="btn danger small"
              type="button"
              onClick={() =>
                update(
                  'faq',
                  f.faq.filter((_, j) => i !== j)
                )
              }
            >
              <Trash2 size={16} /> Remove
            </button>
          </div>
        ))}
      </div>
      <div className="panel stack" id="settings-policies">
        <h2>Store policies</h2>
        <p>
          Enter reviewed business-specific policies. Leaving a field empty uses
          the clearly labelled storefront template.
        </p>
        {Object.entries(policyNames).map(([k, l]) => (
          <Field key={k} label={l}>
            <textarea
              rows={5}
              value={f.policies?.[k] || ''}
              onChange={(e) =>
                update('policies', { ...f.policies, [k]: e.target.value })
              }
            />
          </Field>
        ))}
      </div>
      {err && <div className="error-box">{err}</div>}
      {msg && <div className="notice">{msg}</div>}
      <button className="btn" disabled={busy || uploads > 0}>
        <Save size={17} /> {busy ? 'Saving…' : 'Publish settings'}
      </button>
    </form>
  );
}
export function Settings(props) {
  return (
    <div className="page-settings">
      <SettingsContent {...props} />
    </div>
  );
}
