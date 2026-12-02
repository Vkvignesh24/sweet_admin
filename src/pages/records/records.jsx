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
import './records.css';
function RecordsContent({ type }) {
  const load = useLoad(() => api('/admin/' + type), [type]),
    [q, setQ] = useState(''),
    [err, setErr] = useState('');
  const rows = (load.data || []).filter((x) =>
    JSON.stringify(x).toLowerCase().includes(q.toLowerCase())
  );
  return (
    <>
      <PageHead
        title={
          {
            customers: 'Customers',
            contacts: 'Customer enquiries',
            reviews: 'Product reviews',
          }[type]
        }
        description={
          {
            customers: 'View registered customer accounts.',
            contacts: 'Read messages sent from the contact form.',
            reviews: 'Moderate reviews from verified delivered orders.',
          }[type]
        }
      />
      <State {...load} retry={load.reload}>
        <div className="panel stack">
          <input
            placeholder="Search records"
            aria-label="Search records"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          {err && <div className="error-box">{err}</div>}
          {!rows.length && <Empty title="No records found" />}
          {rows.map((r) => (
            <div className="record" key={r._id}>
              <div>
                <b>{r.name}</b>
                <small>{r.email || date(r.createdAt)}</small>
                {type === 'contacts' && <p>{r.message}</p>}
                {type === 'reviews' && (
                  <>
                    <small>
                      {'★'.repeat(r.rating)} · Product ID: {r.item}
                    </small>
                    <p>{r.comment}</p>
                  </>
                )}
              </div>
              {type === 'reviews' && (
                <button
                  className="btn outline small"
                  onClick={async () => {
                    try {
                      await api('/admin/reviews/' + r._id, {
                        method: 'PATCH',
                        body: { approved: !r.approved },
                      });
                      load.reload();
                    } catch (e) {
                      setErr(e.message);
                    }
                  }}
                >
                  {r.approved ? 'Hide review' : 'Approve review'}
                </button>
              )}
            </div>
          ))}
        </div>
      </State>
    </>
  );
}
export function Records(props) {
  return (
    <div className="page-records">
      <RecordsContent {...props} />
    </div>
  );
}
