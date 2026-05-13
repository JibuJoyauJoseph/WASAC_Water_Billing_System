// src/pages/bills/Bills.js
import { useState, useEffect, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import Layout from '../../components/layout/Layout';
import { Badge, Spinner, Pagination, useAlert, Modal, StatCard, fmt } from '../../components/ui';
import { api } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';

// ── Bills List ────────────────────────────────────────────────────────────────
export default function Bills() {
  const [bills, setBills]     = useState([]);
  const [total, setTotal]     = useState(0);
  const [pages, setPages]     = useState(1);
  const [page,  setPage]      = useState(1);
  const [loading, setLoading] = useState(true);
  const [showGen, setShowGen] = useState(false);
  const [filters, setFilters] = useState({ search:'', status:'', period:'' });
  const { alertEl, showAlert } = useAlert();
  const { can } = useAuth();

  const load = useCallback(() => {
    setLoading(true);
    api.get('/bills', { ...filters, page, limit:15 })
      .then(d => { setBills(d.bills); setTotal(d.total); setPages(d.pages||1); })
      .finally(() => setLoading(false));
  }, [filters, page]);

  useEffect(() => { load(); }, [load]);
  const setF = k => e => { setFilters(f=>({...f,[k]:e.target.value})); setPage(1); };

  const markOverdue = async () => {
    const d = await api.post('/bills/mark-overdue');
    showAlert('success', `${d.updated} bill(s) marked as overdue.`);
    load();
  };

  return (
    <Layout title="Bills">
      {alertEl}
      <div className="page-header">
        <div><h1>Bills</h1><p>{total} total invoices</p></div>
        <div className="page-header-actions">
          {can('admin','billing_officer') && <>
            <button className="btn btn-outline" onClick={markOverdue}>⚠️ Mark Overdue</button>
            <button className="btn btn-primary" onClick={() => setShowGen(true)}>+ Generate Bill</button>
          </>}
        </div>
      </div>

      <div className="filter-bar">
        <div className="search-wrap"><span className="search-icon">🔍</span>
          <input className="form-control" placeholder="Search bill number, customer…" value={filters.search} onChange={setF('search')} />
        </div>
        <select className="form-control" value={filters.status} onChange={setF('status')}>
          <option value="">All Statuses</option>
          {['unpaid','paid','partial','overdue','disputed'].map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <input type="month" className="form-control" value={filters.period} onChange={setF('period')} />
        {Object.values(filters).some(Boolean) &&
          <button className="btn btn-outline btn-sm" onClick={() => {setFilters({search:'',status:'',period:''});setPage(1);}}>✕ Clear</button>}
      </div>

      <div className="card">
        <div className="table-wrap">
          {loading ? <div style={{padding:40,textAlign:'center'}}><Spinner /></div> :
          bills.length===0 ? <div className="empty-state"><div className="es-icon">🧾</div><p>No bills found</p></div> :
          <table>
            <thead><tr><th>Bill #</th><th>Customer</th><th>Period</th><th>Consumption</th><th>Total Amount</th><th>Balance Due</th><th>Due Date</th><th>Status</th><th></th></tr></thead>
            <tbody>{bills.map(b => (
              <tr key={b.id}>
                <td><Link to={`/bills/${b.id}`} className="mono">{b.bill_number}</Link></td>
                <td><div style={{fontWeight:500}}>{b.full_name}</div><div className="mono" style={{fontSize:11}}>{b.customer_number}</div></td>
                <td><span style={{fontSize:12,color:'var(--muted)'}}>{b.billing_period}</span></td>
                <td><span className="amount">{fmt.m3(b.consumption)}</span></td>
                <td><span className="amount">{fmt.rwf(b.total_amount)}</span></td>
                <td><span className="amount" style={{color:parseFloat(b.balance_due)>0?'var(--red)':'var(--green)',fontWeight:600}}>{fmt.rwf(b.balance_due)}</span></td>
                <td style={{color:new Date(b.due_date)<new Date()&&b.status!=='paid'?'var(--red)':'inherit'}}>{fmt.date(b.due_date)}</td>
                <td><Badge status={b.status} /></td>
                <td><Link to={`/bills/${b.id}`} className="btn btn-outline btn-sm">View</Link></td>
              </tr>
            ))}</tbody>
          </table>}
        </div>
        <div style={{padding:'0 14px'}}><Pagination page={page} pages={pages} onPage={setPage} /></div>
      </div>

      <GenerateBillModal open={showGen} onClose={() => setShowGen(false)}
        onSaved={() => { showAlert('success','Bill generated successfully.'); setShowGen(false); load(); }} />
    </Layout>
  );
}

// ── Bill Detail ───────────────────────────────────────────────────────────────
export function BillDetail() {
  const { id } = useParams();
  const [bill, setBill]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [showPay, setShowPay] = useState(false);
  const { alertEl, showAlert } = useAlert();
  const { can } = useAuth();

  const load = () => {
    setLoading(true);
    api.get(`/bills/${id}`).then(d => setBill(d.bill)).finally(() => setLoading(false));
  };
  useEffect(load, [id]);

  if (loading) return <Layout title="Bill Detail"><Spinner full /></Layout>;
  if (!bill)   return <Layout title="Bill Detail"><div className="empty-state"><p>Bill not found.</p></div></Layout>;

  return (
    <Layout title={`Bill — ${bill.bill_number}`}>
      {alertEl}
      <div className="page-header">
        <div>
          <h1>{bill.bill_number}</h1>
          <p>Period: {bill.billing_period} · Issued: {fmt.date(bill.issue_date)}</p>
        </div>
        <div className="page-header-actions">
          <Badge status={bill.status} text={bill.status.toUpperCase()} />
          {bill.status !== 'paid' && can('admin','billing_officer') &&
            <button className="btn btn-success" onClick={() => setShowPay(true)}>💳 Record Payment</button>}
        </div>
      </div>

      <div className="grid-2">
        {/* Bill summary */}
        <div className="card">
          <div className="card-header"><span className="card-title">Invoice Summary</span></div>
          <div className="card-body">
            {[
              ['Customer',       bill.full_name],
              ['Account #',      <span className="mono">{bill.customer_number}</span>],
              ['Meter #',        <span className="mono">{bill.meter_number}</span>],
              ['Previous Reading', fmt.m3(bill.previous_reading)],
              ['Current Reading',  fmt.m3(bill.current_reading)],
              ['Consumption',    <strong>{fmt.m3(bill.consumption)}</strong>],
              ['Unit Price',     <span className="amount">{fmt.rwf(bill.unit_price)} / m³</span>],
              ['Water Charge',   <span className="amount">{fmt.rwf(bill.water_charge)}</span>],
              ['Fixed Charge',   <span className="amount">{fmt.rwf(bill.fixed_charge)}</span>],
              ['VAT (18%)',      <span className="amount">{fmt.rwf(bill.tax_amount)}</span>],
              ['Previous Balance',<span className="amount" style={{color:parseFloat(bill.previous_balance)>0?'var(--red)':'inherit'}}>{fmt.rwf(bill.previous_balance)}</span>],
              ['─────────', '─────────'],
              ['Total Amount',   <strong className="amount" style={{fontSize:16}}>{fmt.rwf(bill.total_amount)}</strong>],
              ['Amount Paid',    <span className="amount" style={{color:'var(--green)'}}>{fmt.rwf(bill.amount_paid)}</span>],
              ['Balance Due',    <strong className="amount" style={{color:parseFloat(bill.balance_due)>0?'var(--red)':'var(--green)',fontSize:16}}>{fmt.rwf(bill.balance_due)}</strong>],
            ].map(([l,v]) => (
              <div className="detail-row" key={l}>
                <div className="detail-label">{l}</div>
                <div className="detail-value">{v}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Payments */}
        <div>
          <div className="stats-grid" style={{gridTemplateColumns:'1fr 1fr',marginBottom:16}}>
            <StatCard label="Total Amount"  value={fmt.rwf(bill.total_amount)}  accent="var(--blue)" />
            <StatCard label="Balance Due"   value={fmt.rwf(bill.balance_due)}   accent={parseFloat(bill.balance_due)>0?'var(--red)':'var(--green)'} />
          </div>
          <div className="card">
            <div className="card-header"><span className="card-title">Payment History</span></div>
            {(bill.payments||[]).length===0
              ? <div className="empty-state" style={{padding:30}}><div className="es-icon">💳</div><p>No payments yet</p></div>
              : <div className="table-wrap">
                  <table>
                    <thead><tr><th>Receipt #</th><th>Amount</th><th>Method</th><th>Date</th><th>Received By</th></tr></thead>
                    <tbody>{bill.payments.map(p => (
                      <tr key={p.id}>
                        <td><span className="mono">{p.receipt_number}</span></td>
                        <td><span className="amount" style={{color:'var(--green)',fontWeight:600}}>{fmt.rwf(p.amount)}</span></td>
                        <td><Badge status={p.payment_method} text={p.payment_method.replace('_',' ')} /></td>
                        <td>{fmt.date(p.payment_date)}</td>
                        <td>{p.received_by_name}</td>
                      </tr>
                    ))}</tbody>
                  </table>
                </div>
            }
          </div>
        </div>
      </div>

      <PaymentModal open={showPay} bill={bill} onClose={() => setShowPay(false)}
        onSaved={d => { showAlert('success',`Payment recorded. Receipt: ${d.receipt_number}`); setShowPay(false); load(); }} />
    </Layout>
  );
}

// ── Generate Bill Modal ───────────────────────────────────────────────────────
function GenerateBillModal({ open, onClose, onSaved }) {
  const [readings, setReadings] = useState([]);
  const [form, setForm] = useState({ meter_reading_id:'', previous_balance:0 });
  const [err, setErr]   = useState(''); const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) api.get('/readings', { status:'pending', limit:100 }).then(d => setReadings(d.readings||[]));
  }, [open]);

  const save = async () => {
    setLoading(true); setErr('');
    try { const d = await api.post('/bills/generate', form); onSaved(d.bill); }
    catch(e) { setErr(e.message); } finally { setLoading(false); }
  };

  const sel = readings.find(r => r.id===parseInt(form.meter_reading_id));

  return (
    <Modal open={open} onClose={onClose} title="Generate Bill"
      footer={<><button className="btn btn-outline" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={save} disabled={loading||!form.meter_reading_id}>{loading?'Generating…':'Generate Bill'}</button></>}>
      {err && <div className="alert alert-error mb-4">❌ {err}</div>}
      <div className="form-group">
        <label className="form-label">Pending Meter Reading <span>*</span></label>
        <select className="form-control" value={form.meter_reading_id} onChange={e => setForm(f=>({...f,meter_reading_id:e.target.value}))}>
          <option value="">Select reading…</option>
          {readings.map(r => <option key={r.id} value={r.id}>{r.meter_number} — {r.full_name} — {r.consumption} m³ ({fmt.date(r.reading_date)})</option>)}
        </select>
      </div>
      {sel && <div className="alert alert-info mb-4">📊 Consumption: <strong>{fmt.m3(sel.consumption)}</strong> for {sel.full_name}</div>}
      <div className="form-group">
        <label className="form-label">Previous Balance (RWF)</label>
        <input type="number" className="form-control" value={form.previous_balance} onChange={e => setForm(f=>({...f,previous_balance:e.target.value}))} min="0" />
      </div>
    </Modal>
  );
}

// ── Payment Modal ─────────────────────────────────────────────────────────────
function PaymentModal({ open, bill, onClose, onSaved }) {
  const [form, setForm] = useState({ amount:'', payment_method:'cash', transaction_reference:'', payment_date:new Date().toISOString().slice(0,10), notes:'' });
  const [err, setErr]   = useState(''); const [loading, setLoading] = useState(false);
  const set = k => e => setForm(f=>({...f,[k]:e.target.value}));

  useEffect(() => { if (open && bill) setForm(f=>({...f, amount: bill.balance_due})); }, [open, bill]);

  const save = async () => {
    setLoading(true); setErr('');
    try { const d = await api.post(`/bills/${bill.id}/payment`, form); onSaved(d); }
    catch(e) { setErr(e.message); } finally { setLoading(false); }
  };

  return (
    <Modal open={open} onClose={onClose} title="Record Payment"
      footer={<><button className="btn btn-outline" onClick={onClose}>Cancel</button><button className="btn btn-success" onClick={save} disabled={loading}>{loading?'Saving…':'Save Payment'}</button></>}>
      {err && <div className="alert alert-error mb-4">❌ {err}</div>}
      {bill && <div className="alert alert-info mb-4">💰 Balance due: <strong>{fmt.rwf(bill.balance_due)}</strong></div>}
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Amount (RWF) <span>*</span></label>
          <input type="number" className="form-control" value={form.amount} onChange={set('amount')} min="1" max={bill?.balance_due} />
        </div>
        <div className="form-group">
          <label className="form-label">Payment Method</label>
          <select className="form-control" value={form.payment_method} onChange={set('payment_method')}>
            <option value="cash">Cash</option><option value="mobile_money">Mobile Money</option><option value="bank_transfer">Bank Transfer</option><option value="card">Card</option>
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Payment Date</label>
          <input type="date" className="form-control" value={form.payment_date} onChange={set('payment_date')} />
        </div>
        <div className="form-group">
          <label className="form-label">Transaction Reference</label>
          <input className="form-control" value={form.transaction_reference} onChange={set('transaction_reference')} placeholder="MoMo ref, bank ref…" />
        </div>
      </div>
    </Modal>
  );
}
