// src/pages/reports/Reports.js
import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import Layout from '../../components/layout/Layout';
import { Spinner, fmt } from '../../components/ui';
import { api } from '../../services/api';

const TABS = ['Revenue', 'Consumption', 'Outstanding', 'Customers'];
const MONTHS = ['','Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const PIE_C  = ['#1A73E8','#10B981','#F59E0B','#EF4444','#8B5CF6','#00B4D8','#EC4899'];

export default function Reports() {
  const [tab, setTab]         = useState('Revenue');
  const [data, setData]       = useState(null);
  const [loading, setLoading] = useState(false);
  const [year, setYear]       = useState(new Date().getFullYear());
  const [month, setMonth]     = useState(new Date().toISOString().slice(0,7));

  useEffect(() => {
    setLoading(true); setData(null);
    const endpoints = {
      Revenue:     `/reports/revenue?year=${year}`,
      Consumption: `/reports/consumption?month=${month}`,
      Outstanding: '/reports/outstanding',
      Customers:   '/reports/customers',
    };
    api.get(endpoints[tab]).then(d => setData(d)).finally(() => setLoading(false));
  }, [tab, year, month]);

  return (
    <Layout title="Reports & Analytics">
      {/* Tab bar */}
      <div style={{display:'flex',gap:8,marginBottom:20,flexWrap:'wrap'}}>
        {TABS.map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`btn ${tab===t?'btn-primary':'btn-outline'}`}
            style={{minWidth:120}}>
            { {Revenue:'💰',Consumption:'💧',Outstanding:'⚠️',Customers:'👥'}[t] } {t}
          </button>
        ))}

        {/* Filters */}
        <div style={{marginLeft:'auto',display:'flex',gap:8}}>
          {tab==='Revenue' &&
            <select className="form-control" value={year} onChange={e=>setYear(e.target.value)} style={{width:'auto'}}>
              {[2024,2025,2026].map(y=><option key={y} value={y}>{y}</option>)}
            </select>
          }
          {tab==='Consumption' &&
            <input type="month" className="form-control" value={month} onChange={e=>setMonth(e.target.value)} style={{width:'auto'}} />
          }
        </div>
      </div>

      {loading && <Spinner full />}

      {/* Revenue */}
      {tab==='Revenue' && data && !loading && (
        <div>
          <div className="stats-grid" style={{gridTemplateColumns:'repeat(3,1fr)',marginBottom:20}}>
            <div className="stat-card" style={{'--accent':'var(--green)'}}>
              <div className="stat-label">Annual Revenue {year}</div>
              <div className="stat-value" style={{fontSize:20}}>{fmt.rwf(data.annual)}</div>
            </div>
            <div className="stat-card" style={{'--accent':'var(--blue)'}}>
              <div className="stat-label">Total Transactions</div>
              <div className="stat-value" style={{fontSize:20}}>{data.monthly.reduce((s,m)=>s+m.transactions,0)}</div>
            </div>
            <div className="stat-card" style={{'--accent':'var(--purple)'}}>
              <div className="stat-label">Avg Monthly Revenue</div>
              <div className="stat-value" style={{fontSize:20}}>{fmt.rwf(data.annual/(data.monthly.length||1))}</div>
            </div>
          </div>
          <div className="grid-2">
            <div className="card">
              <div className="card-header"><span className="card-title">Monthly Revenue {year}</span></div>
              <div className="card-body">
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={data.monthly.map(m=>({name:MONTHS[m.month],total:parseFloat(m.total)}))}>
                    <XAxis dataKey="name" tick={{fontSize:11,fill:'var(--muted)'}} axisLine={false} tickLine={false} />
                    <YAxis tick={{fontSize:10,fill:'var(--muted)'}} axisLine={false} tickLine={false}
                      tickFormatter={v=>v>=1000000?(v/1000000).toFixed(1)+'M':v>=1000?(v/1000).toFixed(0)+'K':v} />
                    <Tooltip formatter={v=>['RWF '+v.toLocaleString(),'Revenue']} contentStyle={{border:'1px solid var(--border)',borderRadius:8,fontSize:12}} />
                    <Bar dataKey="total" fill="var(--blue)" radius={[5,5,0,0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="card">
              <div className="card-header"><span className="card-title">Revenue by Payment Method</span></div>
              <div className="card-body">
                {data.byMethod.length===0
                  ? <div className="empty-state"><p>No data</p></div>
                  : <><ResponsiveContainer width="100%" height={200}>
                      <PieChart>
                        <Pie data={data.byMethod.map(m=>({name:m.payment_method.replace('_',' '),value:parseFloat(m.total)}))} cx="50%" cy="50%" outerRadius={80} dataKey="value" paddingAngle={3}>
                          {data.byMethod.map((_,i)=><Cell key={i} fill={PIE_C[i]} />)}
                        </Pie>
                        <Legend iconType="circle" iconSize={10} formatter={v=><span style={{fontSize:12}}>{v}</span>} />
                        <Tooltip formatter={v=>['RWF '+parseFloat(v).toLocaleString(),'']} contentStyle={{fontSize:12}} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div>
                      {data.byMethod.map((m,i)=>(
                        <div key={m.payment_method} style={{display:'flex',justifyContent:'space-between',padding:'6px 0',borderBottom:'1px solid var(--border)',fontSize:13}}>
                          <span style={{display:'flex',alignItems:'center',gap:6}}><span style={{width:10,height:10,borderRadius:'50%',background:PIE_C[i],display:'inline-block'}} />{m.payment_method.replace('_',' ')}</span>
                          <span className="amount">{fmt.rwf(m.total)} ({m.count} txns)</span>
                        </div>
                      ))}
                    </div>
                  </>
                }
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Consumption */}
      {tab==='Consumption' && data && !loading && (
        <div>
          <div className="stats-grid" style={{gridTemplateColumns:'1fr 1fr 1fr',marginBottom:20}}>
            <div className="stat-card" style={{'--accent':'var(--cyan)'}}><div className="stat-label">Total Consumption</div><div className="stat-value" style={{fontSize:20}}>{fmt.m3(data.total)}</div></div>
            <div className="stat-card" style={{'--accent':'var(--blue)'}}><div className="stat-label">Districts Reporting</div><div className="stat-value" style={{fontSize:20}}>{data.byDistrict.length}</div></div>
            <div className="stat-card" style={{'--accent':'var(--green)'}}><div className="stat-label">Total Customers</div><div className="stat-value" style={{fontSize:20}}>{data.byDistrict.reduce((s,d)=>s+d.customers,0)}</div></div>
          </div>
          <div className="card">
            <div className="card-header"><span className="card-title">Consumption by District — {month}</span></div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>#</th><th>District</th><th>Total (m³)</th><th>Customers</th><th>Avg / Customer</th><th>Share %</th></tr></thead>
                <tbody>{data.byDistrict.map((d,i)=>(
                  <tr key={d.district}>
                    <td style={{color:'var(--muted)'}}>{i+1}</td>
                    <td style={{fontWeight:500}}>{d.district}</td>
                    <td><span className="amount">{fmt.m3(d.total_m3)}</span></td>
                    <td>{d.customers}</td>
                    <td><span className="amount">{fmt.m3(parseFloat(d.avg_m3))}</span></td>
                    <td>
                      <div style={{display:'flex',alignItems:'center',gap:6}}>
                        <div style={{flex:1,height:6,background:'var(--border)',borderRadius:3}}>
                          <div style={{height:'100%',width:`${Math.round((d.total_m3/data.total)*100)}%`,background:'var(--cyan)',borderRadius:3}} />
                        </div>
                        <span style={{fontSize:11,color:'var(--muted)',width:32}}>{Math.round((d.total_m3/data.total)*100)}%</span>
                      </div>
                    </td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Outstanding */}
      {tab==='Outstanding' && data && !loading && (
        <div>
          <div className="stats-grid" style={{gridTemplateColumns:'1fr 1fr',marginBottom:20}}>
            <div className="stat-card" style={{'--accent':'var(--red)'}}><div className="stat-label">Grand Total Outstanding</div><div className="stat-value" style={{fontSize:20,color:'var(--red)'}}>{fmt.rwf(data.grandTotal)}</div></div>
            <div className="stat-card" style={{'--accent':'var(--amber)'}}><div className="stat-label">Customers with Arrears</div><div className="stat-value" style={{fontSize:20}}>{data.outstanding.length}</div></div>
          </div>
          <div className="card">
            <div className="card-header"><span className="card-title">Outstanding Balances — Top 50</span></div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>#</th><th>Customer</th><th>District</th><th>Unpaid Bills</th><th>Oldest Due</th><th>Total Due</th></tr></thead>
                <tbody>{data.outstanding.map((r,i)=>(
                  <tr key={r.id}>
                    <td style={{color:'var(--muted)'}}>{i+1}</td>
                    <td><div style={{fontWeight:500}}>{r.full_name}</div><div className="mono" style={{fontSize:11}}>{r.customer_number}</div></td>
                    <td>{r.district}</td>
                    <td style={{color:'var(--amber)',fontWeight:600}}>{r.bill_count}</td>
                    <td style={{color:new Date(r.oldest_due)<new Date()?'var(--red)':'inherit'}}>{fmt.date(r.oldest_due)}</td>
                    <td><span className="amount fw-700" style={{color:'var(--red)'}}>{fmt.rwf(r.total_due)}</span></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Customers */}
      {tab==='Customers' && data && !loading && (
        <div>
          <div className="stats-grid" style={{gridTemplateColumns:'repeat(4,1fr)',marginBottom:20}}>
            {data.byStatus.map((s,i)=>(
              <div key={s.status} className="stat-card" style={{'--accent':PIE_C[i]}}>
                <div className="stat-label">{s.status} accounts</div>
                <div className="stat-value">{s.count}</div>
              </div>
            ))}
            <div className="stat-card" style={{'--accent':'var(--green)'}}><div className="stat-label">New This Month</div><div className="stat-value">{data.newThisMonth}</div></div>
          </div>
          <div className="grid-2">
            <div className="card">
              <div className="card-header"><span className="card-title">By Customer Type</span></div>
              <div className="card-body">
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={data.byType.map(t=>({name:t.customer_type,value:t.count}))} cx="50%" cy="50%" outerRadius={80} dataKey="value" paddingAngle={3}>
                      {data.byType.map((_,i)=><Cell key={i} fill={PIE_C[i]} />)}
                    </Pie>
                    <Legend iconType="circle" iconSize={10} />
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="card">
              <div className="card-header"><span className="card-title">Top 10 Districts</span></div>
              <div className="card-body">
                {data.byDistrict.map((d,i)=>(
                  <div key={d.district} style={{marginBottom:10}}>
                    <div style={{display:'flex',justifyContent:'space-between',fontSize:13,marginBottom:3}}>
                      <span>{i+1}. {d.district}</span><span style={{color:'var(--muted)'}}>{d.count} customers</span>
                    </div>
                    <div style={{height:5,background:'var(--border)',borderRadius:3}}>
                      <div style={{height:'100%',width:`${(d.count/data.byDistrict[0].count)*100}%`,background:PIE_C[i%PIE_C.length],borderRadius:3}} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
