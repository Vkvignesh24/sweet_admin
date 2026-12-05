export const BUSINESS_TIMEZONE = 'Asia/Kolkata';
const dayFormatter = new Intl.DateTimeFormat('en-CA', { timeZone: BUSINESS_TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit' });
export function businessDay(value = new Date()) {
  const d = new Date(value);
  if (!Number.isFinite(+d)) return '';
  const parts = Object.fromEntries(dayFormatter.formatToParts(d).map(p => [p.type, p.value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}
export function businessDate(value) {
  const d = new Date(value);
  return Number.isFinite(+d) ? d.toLocaleString('en-IN', { timeZone: BUSINESS_TIMEZONE, dateStyle: 'medium', timeStyle: 'short' }) : '—';
}
export const addressText = (c = {}) => [c.address, c.area, c.city, c.state, c.pin].filter(Boolean).join(', ');
export function hasGPS(c = {}) {
  const { latitude, longitude } = c.location || {};
  return Number.isFinite(latitude) && Number.isFinite(longitude) && Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180;
}
export function mapsUrl(c = {}) {
  const query = hasGPS(c) ? `${c.location.latitude},${c.location.longitude}` : [addressText(c), 'India'].filter(Boolean).join(', ');
  return hasGPS(c) || addressText(c) ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(query) : '';
}
export const pendingDelivery = rows => rows.filter(o => o.status === 'CONFIRMED');
export const todayOrders = (rows, now = new Date()) => rows.filter(o => businessDay(o.createdAt) === businessDay(now));
export function csvCell(value) {
  // Neutralize formulas in user-supplied cells before opening in Excel.
  let s = String(value ?? '');
  if (/^[\s\u0000-\u001f]*[=+\-@]/.test(s) || /^[\t\r\n]/.test(s)) s = "'" + s;
  return '"' + s.replaceAll('"', '""') + '"';
}
export function ordersCsv(rows) {
  return [['Order', 'Placed (IST)', 'Customer', 'Mobile', 'House / street', 'Area / village', 'City', 'State', 'PIN', 'Delivery notes', 'GPS latitude', 'GPS longitude', 'GPS accuracy (m)', 'Google Maps', 'Products', 'Status', 'Payment', 'Subtotal (INR)', 'Delivery (INR)', 'Total (INR)'], ...rows.map(o => {
    const c = o.customer || {};
    return [o.number, businessDate(o.createdAt), c.name, c.phone, c.address, c.area, c.city, c.state, c.pin, c.instructions, hasGPS(c) ? c.location.latitude : '', hasGPS(c) ? c.location.longitude : '', hasGPS(c) ? c.location.accuracy : '', mapsUrl(c), (o.items || []).map(i => `${i.name} (${i.weight || 'Combo'}) x ${i.quantity}${i.parts?.length ? ' [' + i.parts.map(p => `${p.name} ${p.weight || ''} x ${p.quantity * i.quantity}`).join('; ') + ']' : ''}`).join('; '), o.status, o.paymentStatus, (o.subtotal || 0)/100, (o.shipping || 0)/100, (o.total || 0)/100];
  })].map(r => r.map(csvCell).join(',')).join('\r\n');
}
export function analytics(rows) {
  const valid = rows.filter(o => o.status !== 'CANCELLED');
  const days = {}, products = {};
  for (const o of rows) {
    const day = businessDay(o.createdAt);
    if (!day) continue;
    const bucket = days[day] ||= { orders: 0, collected: 0 };
    bucket.orders++;
    if (o.status !== 'CANCELLED' && o.paymentStatus === 'PAID') bucket.collected += o.total || 0;
  }
  for (const o of valid) for (const i of o.items || []) {
    const key = `${i.name}${i.type === 'combo' ? ' (combo)' : ''}`;
    products[key] = (products[key] || 0) + i.quantity;
  }
  return { days: Object.entries(days).sort(([a],[b]) => a.localeCompare(b)), products: Object.entries(products).sort((a,b)=>b[1]-a[1]) };
}
