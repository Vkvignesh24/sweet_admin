import React, { useEffect, useState } from 'react';
import { Leaf, AlertCircle, LoaderCircle } from 'lucide-react';
const base = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');
export async function api(path, { method = 'GET', body, headers = {} } = {}) {
  const form = body instanceof FormData;
  let r;
  try {
    r = await fetch(base + path, {
      method,
      credentials: 'include',
      signal:
        typeof AbortSignal.timeout === 'function'
          ? AbortSignal.timeout(form ? 55000 : 25000)
          : undefined,
      headers: {
        'X-BN-Request': '1',
        ...(!form && body !== undefined
          ? { 'Content-Type': 'application/json' }
          : {}),
        ...headers,
      },
      body: body === undefined ? undefined : form ? body : JSON.stringify(body),
    });
  } catch (e) {
    throw new Error(
      e.name === 'TimeoutError' || e.name === 'AbortError'
        ? 'The request took too long. Please retry.'
        : 'Cannot reach the store API. Check that the backend is running.'
    );
  }
  let data;
  try {
    data = await r.json();
  } catch {
    throw Error(
      r.status === 502 || r.status === 503 || r.status === 504
        ? 'Backend is unavailable. Start the API and retry.'
        : 'Unexpected server response. Check API configuration.'
    );
  }
  if (r.status === 401 && path.startsWith('/admin/'))
    window.dispatchEvent(new Event('bn-admin-expired'));
  if (!r.ok)
    throw Object.assign(new Error(data.message || 'Request failed'), {
      status: r.status,
    });
  return data;
}
export const money = (n) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
    minimumFractionDigits: 0,
  }).format((n || 0) / 100);
export const paise = (n) => Math.round(Number(n) * 100);
export const date = (n) =>
  n
    ? new Date(n).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '—';
export function imageUrl(src) {
  if (!src || typeof src !== 'string') return '/image-placeholder.svg';
  if (
    /^\/images\/(nutrition|sweets|homemade|nuts|combo|instant-flour-mix|laddus|ready-mix-podi|homemade-masala|combo-packs)\.(svg|webp)$/i.test(
      src
    )
  )
    return '/image-placeholder.svg';
  if (src.startsWith('/uploads/')) return base.replace(/\/api$/, '') + src;
  return src;
}
// Use only canonical versioned Cloudinary delivery URLs; local and legacy URLs still work.
export function optimizedImage(src, width) {
  const original = imageUrl(src);
  if (
    !width ||
    !/^https:\/\/res\.cloudinary\.com\/[\w-]+\/image\/upload\/v\d+\//.test(
      original
    )
  )
    return original;
  return original.replace(
    '/image/upload/',
    '/image/upload/f_auto,q_auto,c_limit,w_' + width + '/'
  );
}
export function Pic({
  src,
  alt = '',
  className = '',
  widthHint = 640,
  sizes,
  srcSet,
  ...props
}) {
  const original = imageUrl(src);
  const remote = optimizedImage(src, widthHint) !== original;
  const candidates = remote
    ? [320, 640, 960, 1440]
        .filter((w) => w <= Math.max(640, widthHint * 2))
        .map((w) => optimizedImage(src, w) + ' ' + w + 'w')
        .join(', ')
    : undefined;
  return (
    <img
      key={original}
      className={className}
      src={optimizedImage(src, widthHint)}
      srcSet={srcSet || candidates}
      sizes={sizes || (remote ? '(max-width: 600px) 50vw, 320px' : undefined)}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={(e) => {
        const img = e.currentTarget;
        if (!img.src.endsWith('/image-placeholder.svg')) {
          img.removeAttribute('srcset');
          img.src = '/image-placeholder.svg';
        }
      }}
      {...props}
    />
  );
}
export function Brand() {
  return (
    <div className="brand">
      <img src="/brand.svg" alt="" />
      <div>
        Barathi<small>Nutrition</small>
      </div>
    </div>
  );
}
export function useLoad(fn, deps = []) {
  const [data, setData] = useState(null),
    [error, setError] = useState(''),
    [loading, setLoading] = useState(true),
    [version, setVersion] = useState(0);
  useEffect(() => {
    let live = true;
    setLoading(true);
    setError('');
    Promise.resolve()
      .then(fn)
      .then((d) => {
        if (live) setData(d);
      })
      .catch((e) => {
        if (live) setError(e.message);
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [...deps, version]);
  return {
    data,
    error,
    loading,
    reload: () => setVersion((x) => x + 1),
    setData,
  };
}
export function State({ loading, error, children, retry }) {
  if (loading)
    return (
      <div className="state" role="status" aria-live="polite">
        <LoaderCircle className="spin" /> Loading…
      </div>
    );
  if (error)
    return (
      <div className="state error" role="alert">
        <AlertCircle />
        <p>{error}</p>
        {retry && (
          <button className="btn outline" onClick={retry}>
            Try again
          </button>
        )}
      </div>
    );
  return children;
}
export function Empty({
  title = 'Nothing here yet',
  text = 'New items will appear here.',
}) {
  return (
    <div className="state empty">
      <Leaf size={32} />
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  );
}
export function Status({ value }) {
  return (
    <span className={'status ' + String(value).toLowerCase()}>
      {String(value)
        .replaceAll('_', ' ')
        .toLowerCase()
        .replace(/^./, (c) => c.toUpperCase())}
    </span>
  );
}
export function readLocal(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
export function Field({ label, children, ...props }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children || <input {...props} />}
    </label>
  );
}
