// src/components/layout/Layout.js
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

const NAV = [
  { section: 'Main',       items: [{ to:'/dashboard',  icon:'⊞', label:'Dashboard' }] },
  { section: 'Operations', items: [
    { to:'/customers', icon:'👤', label:'Customers' },
    { to:'/meters',    icon:'🔢', label:'Meters'    },
    { to:'/readings',  icon:'📋', label:'Readings'  },
    { to:'/bills',     icon:'🧾', label:'Bills'     },
  ]},
  { section: 'Analytics',  items: [{ to:'/reports', icon:'📊', label:'Reports' }] },
  { section: 'Admin',      admin: true, items: [
    { to:'/users',   icon:'🔐', label:'Users'   },
    { to:'/tariffs', icon:'💲', label:'Tariffs' },
  ]},
];

export default function Layout({ children, title }) {
  const { user, logout, can } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <div className="layout">
      {/* ── Sidebar ── */}
      <aside className="sidebar">
        <NavLink to="/dashboard" className="sidebar-logo">
          <div className="sidebar-logo-icon">💧</div>
          <div>
            <div className="sidebar-logo-name">WaterBills</div>
            <div className="sidebar-logo-sub">WASAC Rwanda</div>
          </div>
        </NavLink>

        <nav className="sidebar-nav">
          {NAV.map(group => {
            if (group.admin && !can('admin')) return null;
            return (
              <div key={group.section}>
                <div className="nav-section">{group.section}</div>
                {group.items.map(({ to, icon, label }) => (
                  <NavLink key={to} to={to}
                    className={({ isActive }) => 'nav-item' + (isActive ? ' active' : '')}>
                    <span className="ni">{icon}</span> {label}
                  </NavLink>
                ))}
              </div>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="user-pill">
            <div className="user-avatar">{user?.name?.slice(0,2).toUpperCase()}</div>
            <div style={{flex:1,minWidth:0}}>
              <div className="user-name" style={{overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{user?.name}</div>
              <div className="user-role">{user?.role?.replace('_',' ')}</div>
            </div>
          </div>
        </div>
      </aside>

      {/* ── Main ── */}
      <div className="main-content">
        <header className="topbar">
          <div className="topbar-title">{title}</div>
          <div className="topbar-right">
            <span className="topbar-date">
              📅 {new Date().toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric'})}
            </span>
            <button className="logout-btn" onClick={handleLogout}>⏏ Logout</button>
          </div>
        </header>
        <div className="page-content">{children}</div>
      </div>
    </div>
  );
}
