// src/pages/auth/Login.js
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

export default function Login() {
  const [form, setForm]   = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate  = useNavigate();

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async e => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      await login(form.email, form.password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight:'100vh', background:'var(--navy)', display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
      {/* Background water pattern */}
      <div style={{ position:'fixed', inset:0, overflow:'hidden', pointerEvents:'none' }}>
        {[...Array(6)].map((_,i) => (
          <div key={i} style={{
            position:'absolute', borderRadius:'50%',
            background:'rgba(0,180,216,0.06)',
            width: 200+i*150, height: 200+i*150,
            top: `${10+i*12}%`, left: `${-5+i*15}%`,
            animation:`pulse${i} ${4+i}s ease-in-out infinite alternate`,
          }} />
        ))}
      </div>

      <div style={{ position:'relative', width:'100%', maxWidth:420 }}>
        {/* Logo */}
        <div style={{ textAlign:'center', marginBottom:32 }}>
          <div style={{ width:60, height:60, background:'linear-gradient(135deg,#00B4D8,#1A73E8)', borderRadius:16, display:'inline-flex', alignItems:'center', justifyContent:'center', fontSize:28, marginBottom:14 }}>💧</div>
          <h1 style={{ fontFamily:'Syne,sans-serif', fontSize:26, fontWeight:800, color:'#fff', marginBottom:4 }}>WASAC Water Billing</h1>
          <p style={{ color:'rgba(255,255,255,.45)', fontSize:14 }}>Sign in to your account</p>
        </div>

        {/* Card */}
        <div style={{ background:'rgba(255,255,255,.06)', backdropFilter:'blur(20px)', border:'1px solid rgba(255,255,255,.1)', borderRadius:16, padding:'32px 28px' }}>
          {error && (
            <div style={{ background:'rgba(239,68,68,.15)', border:'1px solid rgba(239,68,68,.3)', color:'#FCA5A5', borderRadius:8, padding:'10px 14px', marginBottom:16, fontSize:13.5 }}>
              ❌ {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label style={{ display:'block', fontSize:12.5, fontWeight:500, color:'rgba(255,255,255,.7)', marginBottom:6 }}>Email Address</label>
              <input
                type="email" value={form.email} onChange={set('email')} required
                placeholder="you@wasac.rw"
                style={{ width:'100%', padding:'10px 14px', background:'rgba(255,255,255,.08)', border:'1.5px solid rgba(255,255,255,.12)', borderRadius:8, color:'#fff', fontSize:14, outline:'none', fontFamily:'inherit' }}
                onFocus={e => e.target.style.borderColor='rgba(26,115,232,.8)'}
                onBlur={e  => e.target.style.borderColor='rgba(255,255,255,.12)'}
              />
            </div>

            <div className="form-group">
              <label style={{ display:'block', fontSize:12.5, fontWeight:500, color:'rgba(255,255,255,.7)', marginBottom:6 }}>Password</label>
              <input
                type="password" value={form.password} onChange={set('password')} required
                placeholder="••••••••"
                style={{ width:'100%', padding:'10px 14px', background:'rgba(255,255,255,.08)', border:'1.5px solid rgba(255,255,255,.12)', borderRadius:8, color:'#fff', fontSize:14, outline:'none', fontFamily:'inherit' }}
                onFocus={e => e.target.style.borderColor='rgba(26,115,232,.8)'}
                onBlur={e  => e.target.style.borderColor='rgba(255,255,255,.12)'}
              />
            </div>

            <button type="submit" disabled={loading} style={{ width:'100%', padding:'11px', background:'linear-gradient(135deg,#1A73E8,#0F4C81)', border:'none', borderRadius:8, color:'#fff', fontFamily:'Syne,sans-serif', fontWeight:700, fontSize:15, cursor:'pointer', marginTop:8, opacity:loading?0.7:1, display:'flex', alignItems:'center', justifyContent:'center', gap:8 }}>
              {loading ? <><div className="spinner" style={{width:18,height:18,borderWidth:2}} /> Signing in…</> : '→ Sign In'}
            </button>
          </form>

          {/* Demo credentials */}
          <div style={{ marginTop:20, padding:'12px 14px', background:'rgba(0,180,216,.1)', borderRadius:8, border:'1px solid rgba(0,180,216,.2)' }}>
            <p style={{ color:'#00B4D8', fontSize:11.5, fontWeight:600, marginBottom:6 }}>DEMO CREDENTIALS</p>
            {[
              ['Admin',          'admin@wasac.rw',   'admin123'],
              ['Billing Officer','billing@wasac.rw', 'officer123'],
              ['Meter Reader',   'reader@wasac.rw',  'reader123'],
            ].map(([role, email, pwd]) => (
              <div key={role} style={{ display:'flex', justifyContent:'space-between', fontSize:12, color:'rgba(255,255,255,.6)', marginBottom:2 }}>
                <span style={{color:'rgba(255,255,255,.45)'}}>{role}:</span>
                <button onClick={() => setForm({ email, password:pwd })}
                  style={{ background:'none', border:'none', color:'#90E0EF', cursor:'pointer', fontSize:12, fontFamily:'DM Mono,monospace' }}>
                  {email} / {pwd}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      <style>{`@keyframes pulse0{to{transform:scale(1.1)}} @keyframes pulse1{to{transform:scale(1.15)}} @keyframes pulse2{to{transform:scale(1.2)}} @keyframes pulse3{to{transform:scale(1.05)}} @keyframes pulse4{to{transform:scale(1.12)}} @keyframes pulse5{to{transform:scale(1.08)}}`}</style>
    </div>
  );
}
