// src/components/ui/index.js
import { useState, useEffect } from 'react';

// ── Badge ─────────────────────────────────────────────────────────────────────
export const Badge = ({ status, text }) => {
  const map = {
    active:'success', paid:'success', pending:'warning', unpaid:'warning',
    partial:'info', overdue:'danger', suspended:'warning', disconnected:'danger',
    disputed:'secondary', billed:'info', faulty:'danger', replaced:'secondary',
    admin:'purple', billing_officer:'info', meter_reader:'secondary',
    domestic:'info', commercial:'warning', industrial:'purple',
  };
  return <span className={`badge badge-${map[status]||'secondary'}`}>{text||status}</span>;
};

// ── Alert ─────────────────────────────────────────────────────────────────────
export const Alert = ({ type='info', children, onClose }) => (
  <div className={`alert alert-${type}`}>
    <span>{ {success:'✅',error:'❌',warning:'⚠️',info:'ℹ️'}[type] }</span>
    <div style={{flex:1}}>{children}</div>
    {onClose && <button onClick={onClose} style={{background:'none',border:'none',cursor:'pointer',color:'inherit',fontSize:16}}>×</button>}
  </div>
);

// ── useAlert hook ─────────────────────────────────────────────────────────────
export const useAlert = () => {
  const [alert, setAlert] = useState(null);
  const show = (type, msg) => { setAlert({ type, msg }); setTimeout(() => setAlert(null), 4500); };
  const el   = alert ? <Alert type={alert.type} onClose={() => setAlert(null)}>{alert.msg}</Alert> : null;
  return { showAlert: show, alertEl: el };
};

// ── Modal ─────────────────────────────────────────────────────────────────────
export const Modal = ({ open, onClose, title, children, footer, size='md' }) => {
  useEffect(() => {
    const h = e => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', h);
    return () => document.removeEventListener('keydown', h);
  }, [onClose]);
  if (!open) return null;
  return (
    <div className="modal-backdrop" onClick={e => e.target===e.currentTarget && onClose?.()}>
      <div className="modal" style={{ maxWidth: size==='lg' ? 700 : size==='sm' ? 380 : 500 }}>
        <div className="modal-header">
          <span className="modal-title">{title}</span>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-footer">{footer}</div>}
      </div>
    </div>
  );
};

// ── Pagination ────────────────────────────────────────────────────────────────
export const Pagination = ({ page, pages, onPage }) => {
  if (pages <= 1) return null;
  const nums = Array.from({ length: Math.min(pages, 7) }, (_, i) => {
    if (pages <= 7) return i + 1;
    if (page <= 4) return i + 1 <= 5 ? i + 1 : i === 5 ? '…' : pages;
    if (page >= pages - 3) return i === 0 ? 1 : i === 1 ? '…' : pages - 6 + i;
    return i === 0 ? 1 : i === 1 ? '…' : i === 5 ? '…' : i === 6 ? pages : page - 2 + (i - 2);
  });
  return (
    <div className="pagination">
      <button disabled={page===1} onClick={() => onPage(page-1)}>‹</button>
      {nums.map((n,i) => n==='…'
        ? <button key={i} disabled>…</button>
        : <button key={n} className={page===n?'active':''} onClick={() => onPage(n)}>{n}</button>
      )}
      <button disabled={page===pages} onClick={() => onPage(page+1)}>›</button>
    </div>
  );
};

// ── Spinner ───────────────────────────────────────────────────────────────────
export const Spinner = ({ full }) =>
  full
    ? <div className="loading-page"><div className="spinner" style={{width:36,height:36}} /><span>Loading…</span></div>
    : <div className="spinner" />;

// ── Confirm modal ─────────────────────────────────────────────────────────────
export const Confirm = ({ open, onClose, onConfirm, message, loading }) => (
  <Modal open={open} onClose={onClose} title="Confirm Action" size="sm"
    footer={<>
      <button className="btn btn-outline" onClick={onClose}>Cancel</button>
      <button className="btn btn-danger" onClick={onConfirm} disabled={loading}>
        {loading ? <Spinner /> : 'Confirm'}
      </button>
    </>}>
    <p style={{color:'var(--text)'}}>{message}</p>
  </Modal>
);

// ── Stat Card ─────────────────────────────────────────────────────────────────
export const StatCard = ({ label, value, sub, icon, accent='var(--blue)' }) => (
  <div className="stat-card" style={{ '--accent': accent }}>
    <div className="stat-label">{label}</div>
    <div className="stat-value">{value}</div>
    {sub && <div className="stat-sub">{sub}</div>}
    {icon && <div className="stat-icon">{icon}</div>}
  </div>
);

// ── Format helpers ────────────────────────────────────────────────────────────
export const fmt = {
  rwf:  n => 'RWF ' + Number(n||0).toLocaleString('en-RW', { minimumFractionDigits:0 }),
  date: d => d ? new Date(d).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}) : '—',
  num:  n => Number(n||0).toLocaleString(),
  m3:   n => Number(n||0).toFixed(2) + ' m³',
};
