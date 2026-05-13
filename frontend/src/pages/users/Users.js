// src/pages/users/Users.js
import { useState, useEffect } from 'react';
import Layout from '../../components/layout/Layout';
import { Badge, Spinner, useAlert, Modal, fmt } from '../../components/ui';
import { api } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';

export function Users() {
  const [users, setUsers]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const { alertEl, showAlert } = useAlert();
  const { user: me } = useAuth();

  const load = () => {
    setLoading(true);
    api.get('/users').then(d => setUsers(d.users)).finally(() => setLoading(false));
  };
  useEffect(load, []);

  const deactivate = async (u) => {
    try { await api.delete(`/users/${u.id}`); showAlert('success',`${u.name} deactivated.`); load(); }
    catch(e) { showAlert('error', e.message); }
  };

  return (
    <Layout title="User Management">
      {alertEl}
      <div className="page-header">
        <div><h1>System Users</h1><p>{users.length} accounts</p></div>
        <button className="btn btn-primary" onClick={() => { setEditing(null); setShowForm(true); }}>+ New User</button>
      </div>
      <div className="card">
        <div className="table-wrap">
          {loading ? <div style={{padding:40,textAlign:'center'}}><Spinner /></div> :
          <table>
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Readings</th><th>Bills</th><th>Payments</th><th>Last Login</th><th>Status</th><th></th></tr></thead>
            <tbody>{users.map(u => (
              <tr key={u.id}>
                <td style={{fontWeight:500}}>{u.name}{u.id===me?.id && <span style={{marginLeft:6,fontSize:11,color:'var(--blue)'}}>● you</span>}</td>
                <td style={{color:'var(--muted)'}}>{u.email}</td>
                <td><Badge status={u.role} text={u.role.replace('_',' ')} /></td>
                <td style={{textAlign:'center'}}>{u.readings_count}</td>
                <td style={{textAlign:'center'}}>{u.bills_count}</td>
                <td style={{textAlign:'center'}}>{u.payments_count}</td>
                <td style={{fontSize:12,color:'var(--muted)'}}>{u.last_login_at ? fmt.date(u.last_login_at) : 'Never'}</td>
                <td><Badge status={u.is_active?'active':'disconnected'} text={u.is_active?'Active':'Inactive'} /></td>
                <td>
                  <div className="td-actions">
                    <button className="btn btn-outline btn-sm" onClick={() => { setEditing(u); setShowForm(true); }}>Edit</button>
                    {u.id !== me?.id && u.is_active &&
                      <button className="btn btn-danger btn-sm" onClick={() => deactivate(u)}>Deactivate</button>}
                  </div>
                </td>
              </tr>
            ))}</tbody>
          </table>}
        </div>
      </div>
      <UserForm open={showForm} initial={editing} onClose={() => setShowForm(false)}
        onSaved={() => { showAlert('success', editing?'User updated.':'User created.'); setShowForm(false); load(); }} />
    </Layout>
  );
}

function UserForm({ open, initial, onClose, onSaved }) {
  const empty = { name:'', email:'', password:'', role:'billing_officer', is_active:1 };
  const [form, setForm] = useState(empty);
  const [err, setErr]   = useState(''); const [loading, setLoading] = useState(false);
  const set = k => e => setForm(f=>({...f,[k]:e.target.value}));
  useEffect(() => { if (open) { setForm(initial ? { ...initial, password:'' } : empty); setErr(''); } }, [open]);

  const save = async () => {
    setLoading(true); setErr('');
    try {
      initial?.id ? await api.put(`/users/${initial.id}`, form) : await api.post('/users', form);
      onSaved();
    } catch(e) { setErr(e.message); } finally { setLoading(false); }
  };

  return (
    <Modal open={open} onClose={onClose} title={initial?.id ? 'Edit User' : 'New User'}
      footer={<><button className="btn btn-outline" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={save} disabled={loading}>{loading?'Saving…':'Save'}</button></>}>
      {err && <div className="alert alert-error mb-4">❌ {err}</div>}
      <div className="form-row">
        {[['Full Name','name'],['Email','email']].map(([l,n]) => (
          <div className="form-group" key={n}>
            <label className="form-label">{l} <span>*</span></label>
            <input className="form-control" type={n==='email'?'email':'text'} value={form[n]||''} onChange={set(n)} />
          </div>
        ))}
        <div className="form-group">
          <label className="form-label">Role</label>
          <select className="form-control" value={form.role} onChange={set('role')}>
            <option value="admin">Administrator</option>
            <option value="billing_officer">Billing Officer</option>
            <option value="meter_reader">Meter Reader</option>
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">{initial?.id ? 'New Password (leave blank to keep)' : 'Password *'}</label>
          <input type="password" className="form-control" value={form.password||''} onChange={set('password')} />
        </div>
        {initial?.id && <div className="form-group">
          <label className="form-label">Status</label>
          <select className="form-control" value={form.is_active} onChange={e => setForm(f=>({...f,is_active:parseInt(e.target.value)}))}>
            <option value={1}>Active</option><option value={0}>Inactive</option>
          </select>
        </div>}
      </div>
    </Modal>
  );
}

// ── Tariffs Page ──────────────────────────────────────────────────────────────
export function Tariffs() {
  const [tariffs, setTariffs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing]   = useState(null);
  const { alertEl, showAlert }  = useAlert();

  const load = () => {
    setLoading(true);
    api.get('/tariffs').then(d => setTariffs(d.tariffs)).finally(() => setLoading(false));
  };
  useEffect(load, []);

  return (
    <Layout title="Tariff Management">
      {alertEl}
      <div className="page-header">
        <div><h1>Tariff Rates</h1><p>Configure water pricing tiers per customer type</p></div>
        <button className="btn btn-primary" onClick={() => { setEditing(null); setShowForm(true); }}>+ Add Tariff</button>
      </div>
      <div className="card">
        <div className="table-wrap">
          {loading ? <div style={{padding:40,textAlign:'center'}}><Spinner /></div> :
          <table>
            <thead><tr><th>Name</th><th>Type</th><th>Units Range (m³)</th><th>Unit Price (RWF/m³)</th><th>Fixed Charge (RWF)</th><th>Effective From</th><th>Status</th><th></th></tr></thead>
            <tbody>{tariffs.map(t=>(
              <tr key={t.id}>
                <td style={{fontWeight:500}}>{t.name}</td>
                <td><Badge status={t.customer_type} /></td>
                <td><span className="mono">{t.min_units} – {t.max_units??'∞'}</span></td>
                <td><span className="amount">{fmt.rwf(t.unit_price)}</span></td>
                <td><span className="amount">{fmt.rwf(t.fixed_charge)}</span></td>
                <td>{fmt.date(t.effective_from)}</td>
                <td><Badge status={t.is_active?'active':'disconnected'} text={t.is_active?'Active':'Inactive'} /></td>
                <td><button className="btn btn-outline btn-sm" onClick={() => { setEditing(t); setShowForm(true); }}>Edit</button></td>
              </tr>
            ))}</tbody>
          </table>}
        </div>
      </div>
      <TariffForm open={showForm} initial={editing} onClose={() => setShowForm(false)}
        onSaved={() => { showAlert('success','Tariff saved.'); setShowForm(false); load(); }} />
    </Layout>
  );
}

function TariffForm({ open, initial, onClose, onSaved }) {
  const empty = { name:'', customer_type:'domestic', min_units:0, max_units:'', unit_price:'', fixed_charge:0, effective_from:new Date().toISOString().slice(0,10), is_active:1 };
  const [form, setForm] = useState(empty);
  const [err, setErr]   = useState(''); const [loading, setLoading] = useState(false);
  const set = k => e => setForm(f=>({...f,[k]:e.target.value}));
  useEffect(() => { if (open) { setForm(initial ? { ...initial } : empty); setErr(''); } }, [open]);

  const save = async () => {
    setLoading(true); setErr('');
    try {
      initial?.id ? await api.put(`/tariffs/${initial.id}`, form) : await api.post('/tariffs', form);
      onSaved();
    } catch(e) { setErr(e.message); } finally { setLoading(false); }
  };

  return (
    <Modal open={open} onClose={onClose} title={initial?.id ? 'Edit Tariff' : 'New Tariff'}
      footer={<><button className="btn btn-outline" onClick={onClose}>Cancel</button><button className="btn btn-primary" onClick={save} disabled={loading}>{loading?'Saving…':'Save Tariff'}</button></>}>
      {err && <div className="alert alert-error mb-4">❌ {err}</div>}
      <div className="form-row">
        <div className="form-group" style={{gridColumn:'1/-1'}}><label className="form-label">Tariff Name</label><input className="form-control" value={form.name||''} onChange={set('name')} /></div>
        <div className="form-group"><label className="form-label">Customer Type</label>
          <select className="form-control" value={form.customer_type} onChange={set('customer_type')}>
            <option value="domestic">Domestic</option><option value="commercial">Commercial</option><option value="industrial">Industrial</option>
          </select>
        </div>
        <div className="form-group"><label className="form-label">Effective From</label><input type="date" className="form-control" value={form.effective_from||''} onChange={set('effective_from')} /></div>
        <div className="form-group"><label className="form-label">Min Units (m³)</label><input type="number" className="form-control" value={form.min_units||0} onChange={set('min_units')} min="0" /></div>
        <div className="form-group"><label className="form-label">Max Units (m³, blank=unlimited)</label><input type="number" className="form-control" value={form.max_units||''} onChange={set('max_units')} min="0" /></div>
        <div className="form-group"><label className="form-label">Unit Price (RWF/m³)</label><input type="number" className="form-control" value={form.unit_price||''} onChange={set('unit_price')} min="0" /></div>
        <div className="form-group"><label className="form-label">Fixed Monthly Charge (RWF)</label><input type="number" className="form-control" value={form.fixed_charge||0} onChange={set('fixed_charge')} min="0" /></div>
      </div>
    </Modal>
  );
}
