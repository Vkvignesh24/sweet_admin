import { businessDay, addressText } from './delivery-utils.js';
// UI helpers only. The backend remains authoritative for order transitions and totals.
export function filterOrders(
  rows,
  { status = '', query = '', from = '', to = '', payment = '' } = {}
) {
  const q = query.trim().toLowerCase();
  return rows.filter(
    (o) =>
      (!status || o.status === status) &&
      (!payment || o.paymentStatus === payment) &&
      (!q ||
        `${o.number || ''} ${o.customer?.name || ''} ${o.customer?.phone || ''} ${o.customer?.email || ''} ${addressText(o.customer || {})}`
          .toLowerCase()
          .includes(q)) &&
      (!from || businessDay(o.createdAt) >= from) &&
      (!to || (businessDay(o.createdAt) && businessDay(o.createdAt) <= to))
  );
}
export function orderCounts(rows) {
  const counts = {
    all: rows.length,
    PLACED: 0,
    CONFIRMED: 0,
    DELIVERED: 0,
    CANCELLED: 0,
  };
  for (const o of rows)
    if (Object.hasOwn(counts, o.status) && o.status !== 'all')
      counts[o.status]++;
  return counts;
}
export function componentUnits(part, item) {
  return part.quantity * item.quantity;
}
export function availablePacks(parts) {
  return parts.length
    ? Math.min(
        ...parts.map((p) =>
          p.active &&
          p.productStatus === 'active' &&
          p.categoryActive &&
          p.price > 0 &&
          Number.isInteger(p.quantity) &&
          p.quantity > 0
            ? Math.floor(p.stock / p.quantity)
            : 0
        )
      )
    : 0;
}
