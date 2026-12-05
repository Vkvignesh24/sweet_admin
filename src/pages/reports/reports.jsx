import React, { useState } from 'react';
import { Download, FileText } from 'lucide-react';
import { api, money, State, Empty, Field, useLoad } from '../../shared';
import { PageHead } from '../../catalog';
import { filterOrders, orderCounts } from '../../order-utils.js';
import { analytics, businessDay } from '../../delivery-utils.js';
import { downloadOrders, printOrders } from '../../order-export.js';
import './reports.css';
const past = n => businessDay(new Date(Date.now() - n * 86400000));
function ReportsContent() {
  const load = useLoad(() => api('/admin/orders'));
  const [from, setFrom] = useState(() => past(29)), [to, setTo] = useState(() => businessDay());
  const [status,setStatus]=useState(''), [payment,setPayment]=useState('');
  const rows = filterOrders(load.data || [], {from,to,status,payment});
  const valid = rows.filter(o => o.status !== 'CANCELLED');
  const paid = valid.filter(o=>o.paymentStatus === 'PAID');
  const sum = xs => xs.reduce((n,o)=>n+(o.total||0),0);
  const { days, products } = analytics(rows);
  const counts=orderCounts(rows);
  const maxOrders = Math.max(1,...days.map(([,v])=>v.orders));
  const maxRevenue = Math.max(1,...days.map(([,v])=>v.collected));
  const maxProducts = Math.max(1,...products.map(([,v])=>v));
  function range(n) {setFrom(n === null ? '' : past(n));setTo(n === null ? '' : businessDay());}
  return <>
    <PageHead title="Sales analytics" description="Orders, cash collection and product demand · India time (IST)" />
    <State {...load} retry={load.reload}>
      <div className="panel stack">
        <div className="analytics-actions">
          <button className="btn outline small" onClick={()=>range(0)}>Today</button><button className="btn outline small" onClick={()=>range(6)}>7 days</button><button className="btn outline small" onClick={()=>range(29)}>30 days</button><button className="btn outline small" onClick={()=>{range(null);setStatus('');setPayment('');}}>All / reset</button>
          <span className="grow"/><button className="btn outline small" disabled={!rows.length} onClick={()=>downloadOrders(rows,'analytics')}><Download size={16}/> CSV</button><button className="btn outline small" disabled={!rows.length} onClick={()=>printOrders(rows,'Orders in selected analytics period')}><FileText size={16}/> Order PDF</button>
        </div>
        <div className="toolbar">
          <Field label="From" type="date" value={from} onChange={e=>setFrom(e.target.value)}/><Field label="To" type="date" min={from || undefined} value={to} onChange={e=>setTo(e.target.value)}/>
          <Field label="Order status"><select value={status} onChange={e=>setStatus(e.target.value)}>{['','PLACED','CONFIRMED','DELIVERED','CANCELLED'].map(s=><option key={s} value={s}>{s || 'All statuses'}</option>)}</select></Field>
          <Field label="Payment"><select value={payment} onChange={e=>setPayment(e.target.value)}>{['','PAID','UNPAID'].map(s=><option key={s} value={s}>{s || 'All payments'}</option>)}</select></Field>
        </div>
        {from && to && from > to && <p className="error-box">Choose an end date on or after the start date.</p>}
      </div>
      <div className="metric-grid">{[['Orders',rows.length],['Order value',money(sum(valid))],['Collected revenue',money(sum(paid))],['COD outstanding',money(sum(valid.filter(o=>o.paymentStatus!=='PAID')))]].map(([label,value])=><div className="panel metric" key={label}><small>{label}</small><strong>{value}</strong></div>)}</div>
      <div className="dash-grid analytics-grid">
        <div className="panel stack"><h2>Order trend</h2><small>Orders by placement date</small>{days.length ? <div className="analytics-chart" role="img" aria-label={days.map(([d,v])=>`${d}: ${v.orders} orders`).join(', ')}>{days.map(([d,v])=><div key={d} className="analytics-column" title={`${d}: ${v.orders} orders`}><b>{v.orders}</b><div className="analytics-column-bar" style={{height:`${Math.max(4, v.orders/maxOrders*110)}px`}}/><small>{d.slice(5)}</small></div>)}</div> : <Empty title="No orders in this period"/>}</div>
        <div className="panel stack"><h2>Order status</h2>{['PLACED','CONFIRMED','DELIVERED','CANCELLED'].map(s=><div className="analytics-status" key={s}><span>{s[0]+s.slice(1).toLowerCase()}</span><div className="bar-track"><div style={{width:`${counts[s]/Math.max(1,rows.length)*100}%`}}/></div><b>{counts[s]}</b></div>)}</div>
        <div className="panel stack"><h2>Collected revenue</h2><small>Current paid orders grouped by order date, not cash-receipt date.</small>{days.some(([,v])=>v.collected) ? days.filter(([,v])=>v.collected).slice(-30).map(([d,v])=><div className="analytics-status" key={d}><small>{d.slice(5)}</small><div className="bar-track"><div style={{width:`${v.collected/maxRevenue*100}%`}}/></div><b>{money(v.collected)}</b></div>) : <Empty title="No collected revenue"/>}</div>
        <div className="panel stack"><h2>Top ordered products</h2><small>Pack quantities, excluding cancelled orders</small>{products.length ? products.slice(0,8).map(([name,n])=><div className="analytics-product" key={name}><div className="row between"><b>{name}</b><span>{n}</span></div><div className="bar-track"><div style={{width:`${n/maxProducts*100}%`}}/></div></div>) : <Empty title="No product orders"/>}</div>
      </div>
    </State>
  </>;
}
export function Reports(props) {return <div className="page-reports"><ReportsContent {...props}/></div>;}
