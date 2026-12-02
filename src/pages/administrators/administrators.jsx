import React, { useState } from 'react';
import { ShieldCheck, UserPlus, Eye, EyeOff } from 'lucide-react';
import { api, Field, State, useLoad, date } from '../../shared';
import { PageHead } from '../../catalog';
import './administrators.css';
export default function Administrators() {
  const list = useLoad(() => api('/admin/accounts'));
  const [show, setShow] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [success, setSuccess] = useState('');
  async function create(e) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    setError('');
    setSuccess('');
    if (new TextEncoder().encode(values.password).length > 72) {
      setError('Password must not exceed 72 UTF-8 bytes.');
      return;
    }
    if (values.password !== values.confirm) {
      setError('New passwords do not match.');
      return;
    }
    delete values.confirm;
    setBusy(true);
    try {
      await api('/admin/accounts', { method: 'POST', body: values });
      form.reset();
      setSuccess('Administrator created successfully. They can now sign in.');
      list.reload();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="administrators-page">
      <PageHead
        title="Administrators"
        description="Manage trusted people who have full store access."
      />
      <div className="admin-access-note">
        <ShieldCheck size={24} />
        <div>
          <b>Full administrative access</b>
          <p>
            Only invite trusted staff. Creating an administrator requires your
            current password and is recorded in the audit log.
          </p>
        </div>
      </div>
      <div className="admin-access-grid">
        <section className="panel stack">
          <h2>
            <UserPlus size={21} /> Create administrator
          </h2>
          <form className="stack" onSubmit={create}>
            <Field label="Full name" name="name" required maxLength={100} />
            <Field
              label="Email address"
              name="email"
              type="email"
              required
              autoComplete="off"
            />
            <Field label="New password (minimum 12 characters)">
              <div className="password">
                <input
                  name="password"
                  type={show ? 'text' : 'password'}
                  minLength={12}
                  maxLength={72}
                  required
                  autoComplete="new-password"
                />
                <button
                  className="icon-btn"
                  type="button"
                  aria-label="Toggle new password visibility"
                  onClick={() => setShow((x) => !x)}
                >
                  {show ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </Field>
            <Field
              label="Confirm new password"
              name="confirm"
              type="password"
              required
              autoComplete="new-password"
            />
            <Field
              label="Your current password"
              name="currentPassword"
              type="password"
              required
              autoComplete="current-password"
            />
            {error && (
              <div className="error-box" role="alert">
                {error}
              </div>
            )}
            {success && (
              <div className="admin-access-success" role="status">
                {success}
              </div>
            )}
            <button className="btn" disabled={busy}>
              {busy ? 'Creating…' : 'Create administrator'}
            </button>
          </form>
        </section>
        <section className="panel stack">
          <h2>Administrator accounts</h2>
          <State {...list} retry={list.reload}>
            {(list.data || []).map((a) => (
              <div className="admin-account-row" key={a._id}>
                <span className="avatar">
                  {a.name?.[0]?.toUpperCase() || 'A'}
                </span>
                <div>
                  <b>{a.name}</b>
                  <small>{a.email}</small>
                  <small>Created {date(a.createdAt)}</small>
                </div>
                <span className="status active">Admin</span>
              </div>
            ))}
          </State>
        </section>
      </div>
    </div>
  );
}
