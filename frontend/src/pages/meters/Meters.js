// src/pages/meters/Meters.js
import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import Layout from '../../components/layout/Layout';
import { Badge, Spinner, Pagination, useAlert, Modal, fmt } from '../../components/ui';
import { api } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';

export default function Meters() {
  const [meters, setMeters]   = useState([]);
  const [total, setTotal]     = useState(0);
  const [page, setPage]       = useState(1);
  const [pages, setPages]     = useState(1);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [filters, setFilters] = useState({ search:'', status:'' });
  const { alertEl, showAlert } = useAlert();
  const { can } = useAuth();

  const load = useCallback(() => {
    setLoading(true);
    api.get('/meters', { ...filters, page, limit:15 })
      .then(d => { setMeters(d.meters); setTotal(d.total); setPages(Math.ceil(d.total/15)||1); })
      .finally(() => setLoading(false));
  }, [filters, page]);

  useEffect(() => { load(); }, [load]);
  const setF = k => e => { setFilters(f=>({...f,[k]:e.target.value})); setPage(1); };

  return (
    <Layout title="Meters">
      {alertEl}
      <div className="page-header">
        <div><h1>Water Meters</h1><p>{total} total meters</p></div>
        {can('admin','billing_officer') &&
          <button className="btn btn-primary" onClick={() => setShowForm(true)}>+ Register Meter</button>}
      </div>
      <div className="filter-bar">
        <div className="search-wrap"><span className="search-icon">🔍</span>
          <input className="form-control" placeholder="Search meter number, customer…" value={filters.search} onChange={setF('search')} />
        </div>
        <select className="form-control" value={filters.status} onChange={setF('status')}>
          <option value="">All Statuses</option><option value="active">Active</option><option value="faulty">Faulty</option><option value="replaced">Replaced</option>
        </select>
      </div>
      <div className="card">
        <div className="table-wrap">
          {loading ? <div style={{padding:40,textAlign:'center'}}><Spinner /></div> :
          meters.length===0 ? <div className="empty-state"><div className="es-icon">🔢</div><p>No meters found</p></div> :
          <table>
            <thead><tr><th>Meter #</th><th>Customer</th><th>Type</th><th>Location</th><th>Installed</th><th>Status</th><th></th></tr></thead>
            <tbody>{meters.map(m => (
              <tr key={m.id}>
                <td><span className="mono">{m.meter_number}</span></td>
                <td><div style={{fontWeight:500}}>{m.full_name}</div><div className="mono" style={{fontSize:11}}>{m.customer_number}</div></td>
                <td><Badge status={m.meter_type} /></td>
                <td style={{maxWidth:160,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{m.location}</td>
                <td>{fmt.date(m.installation_date)}</td>
                <td><Badge status={m.status} /></td>
                <td><Link to={`/meters/${m.id}`} className="btn btn-outline btn-sm">View</Link></td>
              </tr>
            ))}</tbody>
          </table>}
        </div>
        <div style={{padding:'0 14px'}}><Pagination page={page} pages={pages} onPage={setPage} /></div>
      </div>
      <MeterForm open={showForm} onClose={() => setShowForm(false)}
        onSaved={() => { showAlert('success','Meter registered.'); setShowForm(false); load(); }} />
    </Layout>
  );
}

export function MeterForm({ open, onClose, onSaved }) {
  const [form, setForm] = useState({ meter_number:'', customer_id:'', location:'', meter_type:'analog', installation_date:'', initial_reading:0 });
  const [customers, setCustomers] = useState([]);
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const set = k => e => setForm(f=>({...f,[k]:e.target.value}));

  useEffect(() => {
    if (open) api.get('/customers', { status:'active', limit:200 }).then(d => setCustomers(d.customers||[]));
  }, [open]);

  const save = async () => {
    setLoading(true); setErr('');
    try { const d = await api.post('/meters', form); onSaved(d.meter); }
    catch(e) { setErr(e.message); } finally { setLoading(false); }
  };

  return (
    <Modal open={open} onClose={onClose} title="Register New Meter"
      footer={<><button className="btn btn-outline" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={save} disabled={loading}>{loading?'Saving…':'Register'}</button></>}>
      {err && <div className="alert alert-error mb-4">❌ {err}</div>}
      <div className="form-row">
        {[['Meter Number','meter_number'],['Location','location']].map(([l,n]) => (
          <div className="form-group" key={n}>
            <label className="form-label">{l} <span>*</span></label>
            <input className="form-control" value={form[n]} onChange={set(n)} />
          </div>
        ))}
        <div className="form-group">
          <label className="form-label">Customer <span>*</span></label>
          <select className="form-control" value={form.customer_id} onChange={set('customer_id')}>
            <option value="">Select customer…</option>
            {customers.map(c => <option key={c.id} value={c.id}>{c.full_name} ({c.customer_number})</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Meter Type</label>
          <select className="form-control" value={form.meter_type} onChange={set('meter_type')}>
            <option value="analog">Analog</option><option value="digital">Digital</option><option value="smart">Smart</option>
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Installation Date <span>*</span></label>
          <input type="date" className="form-control" value={form.installation_date} onChange={set('installation_date')} />
        </div>
        <div className="form-group">
          <label className="form-label">Initial Reading (m³)</label>
          <input type="number" className="form-control" value={form.initial_reading} onChange={set('initial_reading')} min="0" step="0.01" />
        </div>
      </div>
    </Modal>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Readings Page
// ─────────────────────────────────────────────────────────────────────────────
export function Readings() {
  const [readings, setReadings] = useState([]);
  const [total, setTotal]       = useState(0);
  const [page, setPage]         = useState(1);
  const [loading, setLoading]   = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [filters, setFilters]   = useState({ month:'', status:'' });
  const { alertEl, showAlert }  = useAlert();
  const { can } = useAuth();

  const load = useCallback(() => {
    setLoading(true);
    api.get('/readings', { ...filters, page, limit:15 })
      .then(d => { setReadings(d.readings); setTotal(d.total); })
      .finally(() => setLoading(false));
  }, [filters, page]);

  useEffect(() => { load(); }, [load]);
  const setF = k => e => { setFilters(f=>({...f,[k]:e.target.value})); setPage(1); };

  return (
    <Layout title="Meter Readings">
      {alertEl}
      <div className="page-header">
        <div><h1>Meter Readings</h1><p>{total} readings recorded</p></div>
        <button className="btn btn-primary" onClick={() => setShowForm(true)}>+ Record Reading</button>
      </div>
      <div className="filter-bar">
        <input type="month" className="form-control" value={filters.month} onChange={setF('month')} />
        <select className="form-control" value={filters.status} onChange={setF('status')}>
          <option value="">All Statuses</option><option value="pending">Pending</option><option value="billed">Billed</option><option value="disputed">Disputed</option>
        </select>
      </div>
      <div className="card">
        <div className="table-wrap">
          {loading ? <div style={{padding:40,textAlign:'center'}}><Spinner /></div> :
          readings.length===0 ? <div className="empty-state"><div className="es-icon">📋</div><p>No readings found</p></div> :
          <table>
            <thead><tr><th>Meter #</th><th>Customer</th><th>Prev (m³)</th><th>Current (m³)</th><th>Consumption</th><th>Date</th><th>Read By</th><th>Status</th><th></th></tr></thead>
            <tbody>{readings.map(r => (
              <tr key={r.id}>
                <td><span className="mono">{r.meter_number}</span></td>
                <td>{r.full_name}</td>
                <td><span className="amount">{parseFloat(r.previous_reading).toFixed(2)}</span></td>
                <td><span className="amount">{parseFloat(r.current_reading).toFixed(2)}</span></td>
                <td><span className="amount" style={{color:'var(--blue)',fontWeight:600}}>{fmt.m3(r.consumption)}</span></td>
                <td>{fmt.date(r.reading_date)}</td>
                <td>{r.reader_name}</td>
                <td><Badge status={r.status} /></td>
                <td>
                  {r.status==='pending' && can('admin','billing_officer') &&
                    <Link to={`/bills?reading_id=${r.id}`} className="btn btn-primary btn-sm">Bill →</Link>}
                </td>
              </tr>
            ))}</tbody>
          </table>}
        </div>
        <div style={{padding:'0 14px'}}><Pagination page={page} pages={Math.ceil(total/15)||1} onPage={setPage} /></div>
      </div>
      <ReadingForm open={showForm} onClose={() => setShowForm(false)}
        onSaved={() => { showAlert('success','Reading recorded. You can now generate a bill.'); setShowForm(false); load(); }} />
    </Layout>
  );
}

export function ReadingForm({ open, onClose, onSaved }) {
  const [form, setForm] = useState({ meter_id:'', current_reading:'', reading_date:new Date().toISOString().slice(0,10), notes:'' });
  const [meters, setMeters] = useState([]);
  const [lastReading, setLastReading] = useState(null);
  const [err, setErr] = useState(''); const [loading, setLoading] = useState(false);
  const set = k => e => setForm(f=>({...f,[k]:e.target.value}));

  useEffect(() => {
    if (open) api.get('/meters', { status:'active', limit:200 }).then(d => setMeters(d.meters||[]));
  }, [open]);

  useEffect(() => {
    if (form.meter_id) {
      api.get(`/meters/${form.meter_id}`).then(d => {
        const r = d.meter.readings?.[0];
        setLastReading(r ? parseFloat(r.current_reading) : parseFloat(d.meter.initial_reading||0));
      });
    }
  }, [form.meter_id]);

  const save = async () => {
    setLoading(true); setErr('');
    try { await api.post('/readings', form); onSaved(); }
    catch(e) { setErr(e.message); } finally { setLoading(false); }
  };

  return (
    <Modal open={open} onClose={onClose} title="Record Meter Reading"
      footer={<><button className="btn btn-outline" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={save} disabled={loading}>{loading?'Saving…':'Save Reading'}</button></>}>
      {err && <div className="alert alert-error mb-4">❌ {err}</div>}
      <div className="form-group">
        <label className="form-label">Meter <span>*</span></label>
        <select className="form-control" value={form.meter_id} onChange={set('meter_id')}>
          <option value="">Select meter…</option>
          {meters.map(m => <option key={m.id} value={m.id}>{m.meter_number} — {m.full_name}</option>)}
        </select>
      </div>
      {lastReading !== null && (
        <div className="alert alert-info mb-4">
          📊 Previous reading: <strong className="amount">{lastReading.toFixed(2)} m³</strong>
        </div>
      )}
      <div className="form-row">
        <div className="form-group">
          <label className="form-label">Current Reading (m³) <span>*</span></label>
          <input type="number" className="form-control" value={form.current_reading} onChange={set('current_reading')} min={lastReading||0} step="0.01" />
        </div>
        <div className="form-group">
          <label className="form-label">Reading Date <span>*</span></label>
          <input type="date" className="form-control" value={form.reading_date} onChange={set('reading_date')} max={new Date().toISOString().slice(0,10)} />
        </div>
      </div>
      <div className="form-group">
        <label className="form-label">Notes</label>
        <textarea className="form-control" value={form.notes} onChange={set('notes')} placeholder="Any remarks…" />
      </div>
    </Modal>
  );
}
