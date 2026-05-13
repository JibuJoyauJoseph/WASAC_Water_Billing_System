// src/pages/dashboard/Dashboard.js
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import Layout from '../../components/layout/Layout';
import { StatCard, Badge, Spinner, fmt } from '../../components/ui';
import { api } from '../../services/api';

const MONTHS = ['','Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const PIE_COLORS = { paid:'#10B981', unpaid:'#F59E0B', partial:'#3B82F6', overdue:'#EF4444', disputed:'#8B5CF6' };

export default function Dashboard() {
  const [data, setData]     = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard').then(d => setData(d)).finally(() => setLoading(false));
  }, []);

  if (loading) return <Layout title="Dashboard"><Spinner full /></Layout>;

  const { stats, monthlyRevenue, billStatus, recentBills, topDistricts } = data;

  const revenueData = monthlyRevenue.map(r => ({
    name: MONTHS[r.month], total: parseFloat(r.total),
  }));

  const pieData = (billStatus || []).map(b => ({
    name: b.status, value: parseInt(b.count),
  }));

  return (
    <Layout title="Dashboard">
      {/* ── Stats ── */}
      <div className="stats-grid">
        <StatCard label="Active Customers" value={fmt.num(stats.total_customers)} sub="registered accounts" icon="👥" accent="var(--blue)" />
        <StatCard label="Revenue This Month" value={fmt.rwf(stats.revenue_this_month)} sub="collected payments" icon="💰" accent="var(--green)" />
        <StatCard label="Outstanding Balance" value={fmt.rwf(stats.outstanding_total)} sub="unpaid + overdue" icon="⚠️" accent="var(--amber)" />
        <StatCard label="Overdue Bills" value={fmt.num(stats.overdue_bills)} sub="require follow-up" icon="🔴" accent="var(--red)" />
        <StatCard label="Bills This Month" value={fmt.num(stats.bills_this_month)} sub="invoices generated" icon="🧾" accent="var(--purple)" />
        <StatCard label="Readings This Month" value={fmt.num(stats.readings_this_month)} sub="meter reads recorded" icon="📋" accent="var(--cyan)" />
      </div>

      {/* ── Charts row ── */}
      <div className="grid-2" style={{marginBottom:20}}>
        {/* Revenue chart */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Monthly Revenue</span>
            <Link to="/reports" className="btn btn-outline btn-sm">View All →</Link>
          </div>
          <div className="card-body">
            {revenueData.length === 0
              ? <div className="empty-state"><div className="es-icon">📈</div><p>No revenue data yet</p></div>
              : <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={revenueData} margin={{top:5,right:10,left:0,bottom:0}}>
                    <XAxis dataKey="name" tick={{fontSize:11,fill:'var(--muted)'}} axisLine={false} tickLine={false} />
                    <YAxis tick={{fontSize:10,fill:'var(--muted)'}} axisLine={false} tickLine={false}
                      tickFormatter={v => v>=1000000 ? (v/1000000).toFixed(1)+'M' : v>=1000 ? (v/1000).toFixed(0)+'K' : v} />
                    <Tooltip formatter={(v) => ['RWF '+v.toLocaleString(), 'Revenue']}
                      contentStyle={{border:'1px solid var(--border)',borderRadius:8,fontSize:12}} />
                    <Bar dataKey="total" fill="var(--blue)" radius={[5,5,0,0]} />
                  </BarChart>
                </ResponsiveContainer>
            }
          </div>
        </div>

        {/* Bill status pie */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Bills This Month</span>
            <Link to="/bills" className="btn btn-outline btn-sm">View All →</Link>
          </div>
          <div className="card-body">
            {pieData.length === 0
              ? <div className="empty-state"><div className="es-icon">🧾</div><p>No bills this month</p></div>
              : <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={85}
                      dataKey="value" paddingAngle={3}>
                      {pieData.map((entry, i) => (
                        <Cell key={i} fill={PIE_COLORS[entry.name] || '#94A3B8'} />
                      ))}
                    </Pie>
                    <Legend iconType="circle" iconSize={10}
                      formatter={v => <span style={{fontSize:12,color:'var(--text)'}}>{v}</span>} />
                    <Tooltip contentStyle={{border:'1px solid var(--border)',borderRadius:8,fontSize:12}} />
                  </PieChart>
                </ResponsiveContainer>
            }
          </div>
        </div>
      </div>

      {/* ── Tables row ── */}
      <div className="grid-2">
        {/* Recent bills */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Recent Bills</span>
            <Link to="/bills" className="btn btn-outline btn-sm">See All →</Link>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr>
                <th>Bill #</th><th>Customer</th><th>Amount</th><th>Status</th>
              </tr></thead>
              <tbody>
                {(recentBills||[]).slice(0,6).map(b => (
                  <tr key={b.id}>
                    <td><Link to={`/bills/${b.id}`} className="mono">{b.bill_number}</Link></td>
                    <td style={{maxWidth:140,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{b.full_name}</td>
                    <td><span className="amount">{fmt.rwf(b.total_amount)}</span></td>
                    <td><Badge status={b.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Top districts */}
        <div className="card">
          <div className="card-header">
            <span className="card-title">Top Districts by Consumption</span>
            <Link to="/reports" className="btn btn-outline btn-sm">Reports →</Link>
          </div>
          <div className="card-body">
            {(topDistricts||[]).length === 0
              ? <div className="empty-state"><div className="es-icon">🗺️</div><p>No consumption data</p></div>
              : topDistricts.map((d, i) => {
                  const max = topDistricts[0].total_m3;
                  const pct = Math.round((d.total_m3 / max) * 100);
                  return (
                    <div key={d.district} style={{marginBottom:12}}>
                      <div style={{display:'flex',justifyContent:'space-between',fontSize:13,marginBottom:4}}>
                        <span style={{fontWeight:500}}>{i+1}. {d.district}</span>
                        <span className="mono text-muted">{fmt.m3(d.total_m3)}</span>
                      </div>
                      <div style={{height:6,background:'var(--border)',borderRadius:3,overflow:'hidden'}}>
                        <div style={{height:'100%',width:`${pct}%`,background:`hsl(${210-i*20},80%,${50+i*4}%)`,borderRadius:3,transition:'width .6s'}} />
                      </div>
                    </div>
                  );
                })
            }
          </div>
        </div>
      </div>
    </Layout>
  );
}
