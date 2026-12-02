// UI helpers only. The backend remains authoritative for order transitions and totals.
export function filterOrders(
  rows,
  { status = '', query = '', from = '', to = '' } = {}
) {
  const q = query.trim().toLowerCase();
  const start = from ? new Date(from + 'T00:00:00').getTime() : -Infinity;
  const end = to ? new Date(to + 'T00:00:00') : null;
  if (end) end.setDate(end.getDate() + 1);
  return rows.filter(
    (o) =>
      (!status || o.status === status) &&
      (!q ||
        `${o.number || ''} ${o.customer?.name || ''} ${o.customer?.phone || ''} ${o.customer?.email || ''}`
          .toLowerCase()
          .includes(q)) &&
      (!from || +new Date(o.createdAt) >= start) &&
      (!end || +new Date(o.createdAt) < +end)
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
