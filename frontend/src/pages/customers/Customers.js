// src/pages/customers/Customers.js
import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Layout from '../../components/layout/Layout';
import { Badge, Spinner, Pagination, useAlert, Modal, fmt } from '../../components/ui';
import { api } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [total, setTotal] = useState(0);
  const [page,  setPage]  = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [filters, setFilters] = useState({ search:'', status:'', type:'', district:'' });
  const { alertEl, showAlert } = useAlert();
  const { can } = useAuth();
  const navigate = useNavigate();

  const load = useCallback(() => {
    setLoading(true);
    api.get('/customers', { ...filters, page, limit:15 })
      .then(d => { setCustomers(d.customers); setTotal(d.total); setPages(d.pages||1); setDistricts(d.districts||[]); })
      .finally(() => setLoading(false));
  }, [filters, page]);

  useEffect(() => { load(); }, [load]);

  const setF = k => e => { setFilters(f => ({...f,[k]:e.target.value})); setPage(1); };

  return (
    <Layout title="Customers">
      {alertEl}
      <div className="page-header">
        <div>
          <h1>Customers</h1>
          <p>{total} total registered customers</p>
        </div>
        {can('admin','billing_officer') &&
          <div className="page-header-actions">
            <button className="btn btn-primary" onClick={() => setShowForm(true)}>+ New Customer</button>
          </div>
        }
      </div>

      {/* Filters */}
      <div className="filter-bar">
        <div className="search-wrap">
          <span className="search-icon">🔍</span>
          <input className="form-control" placeholder="Search name, number, phone…" value={filters.search} onChange={setF('search')} />
        </div>
        <select className="form-control" value={filters.status} onChange={setF('status')}>
          <option value="">All Statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
          <option value="disconnected">Disconnected</option>
        </select>
        <select className="form-control" value={filters.type} onChange={setF('type')}>
          <option value="">All Types</option>
          <option value="domestic">Domestic</option>
          <option value="commercial">Commercial</option>
          <option value="industrial">Industrial</option>
        </select>
        <select className="form-control" value={filters.district} onChange={setF('district')}>
          <option value="">All Districts</option>
          {districts.map(d => <option key={d} value={d}>{d}</option>)}
        </select>
        {Object.values(filters).some(Boolean) &&
          <button className="btn btn-outline btn-sm" onClick={() => {setFilters({search:'',status:'',type:'',district:''});setPage(1);}}>✕ Clear</button>
        }
      </div>

      {/* Table */}
      <div className="card">
        <div className="table-wrap">
          {loading ? <div style={{padding:40,textAlign:'center'}}><Spinner /></div> :
          customers.length === 0 ? (
            <div className="empty-state"><div className="es-icon">👤</div><p>No customers found</p></div>
          ) : (
            <table>
              <thead><tr>
                <th>Customer #</th><th>Name</th><th>Type</th><th>District</th>
                <th>Phone</th><th>Meter</th><th>Outstanding</th><th>Status</th><th></th>
              </tr></thead>
              <tbody>
                {customers.map(c => (
                  <tr key={c.id}>
                    <td><span className="mono">{c.customer_number}</span></td>
                    <td><strong>{c.full_name}</strong></td>
                    <td><Badge status={c.customer_type} /></td>
                    <td>{c.district}</td>
                    <td>{c.phone}</td>
                    <td>{c.meter_number ? <span className="mono">{c.meter_number}</span> : <span className="text-muted">—</span>}</td>
                    <td>
                      {parseFloat(c.outstanding||0) > 0
                        ? <span className="amount" style={{color:'var(--red)',fontWeight:600}}>{fmt.rwf(c.outstanding)}</span>
                        : <span className="text-muted" style={{fontSize:12}}>Clear</span>
                      }
                    </td>
                    <td><Badge status={c.status} /></td>
                    <td>
                      <div className="td-actions">
                        <Link to={`/customers/${c.id}`} className="btn btn-outline btn-sm">View</Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div style={{padding:'0 14px'}}><Pagination page={page} pages={pages} onPage={setPage} /></div>
      </div>

      {/* New Customer Modal */}
      <CustomerForm open={showForm} onClose={() => setShowForm(false)}
        onSaved={c => { showAlert('success',`Customer ${c.customer_number} created.`); setShowForm(false); load(); navigate(`/customers/${c.id}`); }} />
    </Layout>
  );
}

// ── CustomerForm Modal ────────────────────────────────────────────────────────
export function CustomerForm({ open, onClose, onSaved, initial }) {
  const empty = { full_name:'', national_id:'', phone:'', email:'', address:'', district:'', sector:'', customer_type:'domestic' };
  const [form, setForm] = useState(initial || empty);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const set = k => e => setForm(f => ({...f,[k]:e.target.value}));

  useEffect(() => { if (open) { setForm(initial||empty); setErrors({}); } }, [open]);

  const save = async () => {
    setLoading(true); setErrors({});
    try {
      const data = initial?.id
        ? await api.put(`/customers/${initial.id}`, form)
        : await api.post('/customers', form);
      onSaved(data.customer);
    } catch(err) {
      setErrors({ _: err.message });
    } finally { setLoading(false); }
  };

  const F = ({ label, name, type='text', required, options, span }) => (
    <div className="form-group" style={span?{gridColumn:'1/-1'}:{}}>
      <label className="form-label">{label}{required&&<span>*</span>}</label>
      {options
        ? <select className={`form-control${errors[name]?' error':''}`} value={form[name]||''} onChange={set(name)}>
            <option value="">Select…</option>
            {options.map(o => <option key={o.v||o} value={o.v||o}>{o.l||o}</option>)}
          </select>
        : <input className={`form-control${errors[name]?' error':''}`} type={type} value={form[name]||''} onChange={set(name)} />
      }
      {errors[name] && <div className="form-error">{errors[name]}</div>}
    </div>
  );

  return (
    <Modal open={open} onClose={onClose} title={initial?.id ? 'Edit Customer' : 'New Customer'} size="lg"
      footer={<>
        <button className="btn btn-outline" onClick={onClose}>Cancel</button>
        <button className="btn btn-primary" onClick={save} disabled={loading}>
          {loading ? 'Saving…' : initial?.id ? 'Update' : 'Create Customer'}
        </button>
      </>}>
      {errors._ && <div className="alert alert-error" style={{marginBottom:14}}>❌ {errors._}</div>}
      <div className="form-row">
        <F label="Full Name"      name="full_name"     required />
        <F label="Phone"          name="phone"         required />
        <F label="National ID"    name="national_id" />
        <F label="Email"          name="email"       type="email" />
        <F label="Customer Type"  name="customer_type" required options={[{v:'domestic',l:'Domestic'},{v:'commercial',l:'Commercial'},{v:'industrial',l:'Industrial'}]} />
        <F label="District"       name="district"      required />
        <F label="Sector"         name="sector"        required />
        {initial?.id && <F label="Status" name="status" options={[{v:'active',l:'Active'},{v:'suspended',l:'Suspended'},{v:'disconnected',l:'Disconnected'}]} />}
        <F label="Address"        name="address"       required span />
      </div>
    </Modal>
  );
}
