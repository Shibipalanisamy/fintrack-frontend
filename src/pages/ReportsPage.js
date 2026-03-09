import { useState, useEffect } from 'react';
import { incomeAPI, expenseAPI } from '../utils/api';
import { fmt, MONTHS, PALETTE } from '../utils/helpers';
import { MonthYearFilter, ChartTooltip } from '../components/UI';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, CartesianGrid } from 'recharts';
import toast from 'react-hot-toast';
import API from '../utils/api';

export default function ReportsPage() {
  const now = new Date();
  const [tab, setTab] = useState('monthly');
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [data, setData] = useState({ income: 0, expenses: 0, savings: 0 });
  const [daily, setDaily] = useState([]);
  const [monthly, setMonthly] = useState([]);
  const [incCat, setIncCat] = useState([]);
  const [expCat, setExpCat] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { load(); }, [tab, month, year]);

  const load = async () => {
    setLoading(true);
    try {
      if (tab === 'monthly') {
        const [iRes, eRes, dRes, icRes, ecRes] = await Promise.all([
          incomeAPI.getAll({ month, year }),
          expenseAPI.getAll({ month, year }),
          expenseAPI.getDaily({ month, year }),
          incomeAPI.getSummary({ month, year }),
          expenseAPI.getSummary({ month, year })
        ]);
        const inc = iRes.data.total || 0, exp = eRes.data.total || 0;
        setData({ income: inc, expenses: exp, savings: inc - exp });
        const days = new Date(year, month, 0).getDate();
        const dmap = {};
        (dRes.data.daily || []).forEach(d => { dmap[d._id] = d.total; });
        setDaily(Array.from({ length: days }, (_, i) => ({ d: String(i + 1), amt: dmap[i + 1] || 0 })));
        setIncCat((icRes.data.summary || []).map((s, i) => ({ name: s._id, value: s.total, color: PALETTE[i] })));
        setExpCat((ecRes.data.summary || []).map((s, i) => ({ name: s._id, value: s.total, color: PALETTE[i] })));
      } else {
        const [miRes, meRes, icRes, ecRes] = await Promise.all([
          incomeAPI.getMonthly({ year }),
          expenseAPI.getMonthly({ year }),
          incomeAPI.getSummary({ year }),
          expenseAPI.getSummary({ year })
        ]);
        const imap = {}, emap = {};
        (miRes.data.monthly || []).forEach(x => { imap[x._id] = x.total; });
        (meRes.data.monthly || []).forEach(x => { emap[x._id] = x.total; });
        const rows = MONTHS.map((n, i) => ({ n, inc: imap[i + 1] || 0, exp: emap[i + 1] || 0, sav: (imap[i + 1] || 0) - (emap[i + 1] || 0) }));
        setMonthly(rows);
        const totalInc = rows.reduce((s, r) => s + r.inc, 0);
        const totalExp = rows.reduce((s, r) => s + r.exp, 0);
        setData({ income: totalInc, expenses: totalExp, savings: totalInc - totalExp });
        setIncCat((icRes.data.summary || []).map((s, i) => ({ name: s._id, value: s.total, color: PALETTE[i] })));
        setExpCat((ecRes.data.summary || []).map((s, i) => ({ name: s._id, value: s.total, color: PALETTE[i] })));
      }
    } catch { toast.error('Failed to load report'); }
    finally { setLoading(false); }
  };

  const exportCSV = (type) => {
    const params = tab === 'monthly' ? { month, year } : { year };
    const q = new URLSearchParams({ ...params, token: localStorage.getItem('token') }).toString();
    const base = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
    window.open(`${base}/export-csv/${type}?${q}`);
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="page-title">📉 Reports</div>
          <div className="page-sub">Financial analysis & insights</div>
        </div>
        <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => exportCSV('income')}>⬇️ Income CSV</button>
          <button className="btn btn-secondary btn-sm" onClick={() => exportCSV('expenses')}>⬇️ Expense CSV</button>
          <button className="btn btn-secondary btn-sm" onClick={() => exportCSV('investments')}>⬇️ Portfolio CSV</button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-4">
        <button className={`btn btn-sm ${tab === 'monthly' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab('monthly')}>📅 Monthly</button>
        <button className={`btn btn-sm ${tab === 'yearly' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTab('yearly')}>📆 Yearly</button>
      </div>

      {/* Filters */}
      <div className="filters">
        {tab === 'monthly' && <MonthYearFilter month={month} year={year} setMonth={setMonth} setYear={setYear} />}
        {tab === 'yearly' && (
          <select className="fs btn-sm" value={year} onChange={e => setYear(+e.target.value)}>
            {Array.from({ length: 5 }, (_, i) => now.getFullYear() - i).map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        )}
      </div>

      {loading ? <div className="spin-center"><div className="spin spin-lg" /></div> : (
        <>
          {/* Totals */}
          <div className="stats mb-5">
            {[
              { icon: '💵', label: 'Total Income', val: fmt(data.income), c: 'var(--green)' },
              { icon: '💸', label: 'Total Expenses', val: fmt(data.expenses), c: 'var(--red)' },
              { icon: '🏦', label: 'Net Savings', val: fmt(data.savings), c: data.savings >= 0 ? 'var(--green)' : 'var(--red)' },
              { icon: '📊', label: 'Savings Rate', val: data.income > 0 ? `${((data.savings / data.income) * 100).toFixed(1)}%` : '0%', c: 'var(--blue)' },
            ].map((s, i) => (
              <div key={i} className="stat" style={{ '--c': s.c }}>
                <div className="stat-icon">{s.icon}</div>
                <div className="stat-val" style={{ color: s.c }}>{s.val}</div>
                <div className="stat-label">{s.label}</div>
              </div>
            ))}
          </div>

          <div className="charts">
            {/* Daily or monthly bar */}
            <div className="card">
              <div className="card-title">{tab === 'monthly' ? `📅 Daily Spending — ${MONTHS[month-1]} ${year}` : `📊 Monthly Overview — ${year}`}</div>
              {tab === 'monthly' ? (
                <ResponsiveContainer width="100%" height={210}>
                  <BarChart data={daily} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="d" tick={{ fontSize: 10, fill: 'var(--t3)' }} tickLine={false} axisLine={false} interval={4} />
                    <YAxis hide />
                    <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(77,158,255,.07)' }} />
                    <Bar dataKey="amt" fill="var(--red)" radius={[3, 3, 0, 0]} maxBarSize={24} name="Expenses" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <ResponsiveContainer width="100%" height={210}>
                  <BarChart data={monthly} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="n" tick={{ fontSize: 10, fill: 'var(--t3)' }} tickLine={false} axisLine={false} />
                    <YAxis hide />
                    <Tooltip contentStyle={{ background: 'var(--bg3)', border: '1px solid var(--border2)', borderRadius: 9, fontSize: 12 }} />
                    <Bar dataKey="inc" fill="var(--green)" name="Income" radius={[3, 3, 0, 0]} maxBarSize={14} />
                    <Bar dataKey="exp" fill="var(--red)" name="Expenses" radius={[3, 3, 0, 0]} maxBarSize={14} />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Income pie */}
            {incCat.length > 0 && (
              <div className="card">
                <div className="card-title">💵 Income by Category</div>
                <div className="flex" style={{ alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <ResponsiveContainer width={140} height={140}>
                    <PieChart><Pie data={incCat} cx="50%" cy="50%" innerRadius={38} outerRadius={65} dataKey="value" paddingAngle={2}>
                      {incCat.map((e, i) => <Cell key={i} fill={e.color} />)}
                    </Pie><Tooltip formatter={v => fmt(v)} /></PieChart>
                  </ResponsiveContainer>
                  <div style={{ flex: 1, minWidth: 100 }}>
                    {incCat.slice(0, 5).map((d, i) => (
                      <div key={i} className="flex justify-between items-center mb-2">
                        <div className="flex items-center gap-2 fs-12"><span style={{ width: 7, height: 7, borderRadius: '50%', background: d.color, flexShrink: 0 }} /><span className="text-muted">{d.name}</span></div>
                        <span className="font-mono fs-12 fw-bold">{fmt(d.value)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Expense pie */}
            {expCat.length > 0 && (
              <div className="card">
                <div className="card-title">💸 Expenses by Category</div>
                <div className="flex" style={{ alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <ResponsiveContainer width={140} height={140}>
                    <PieChart><Pie data={expCat} cx="50%" cy="50%" innerRadius={38} outerRadius={65} dataKey="value" paddingAngle={2}>
                      {expCat.map((e, i) => <Cell key={i} fill={e.color} />)}
                    </Pie><Tooltip formatter={v => fmt(v)} /></PieChart>
                  </ResponsiveContainer>
                  <div style={{ flex: 1, minWidth: 100 }}>
                    {expCat.slice(0, 5).map((d, i) => (
                      <div key={i} className="flex justify-between items-center mb-2">
                        <div className="flex items-center gap-2 fs-12"><span style={{ width: 7, height: 7, borderRadius: '50%', background: d.color, flexShrink: 0 }} /><span className="text-muted">{d.name}</span></div>
                        <span className="font-mono fs-12 fw-bold">{fmt(d.value)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Savings trend (yearly) */}
            {tab === 'yearly' && monthly.length > 0 && (
              <div className="card">
                <div className="card-title">📈 Savings Trend — {year}</div>
                <ResponsiveContainer width="100%" height={210}>
                  <LineChart data={monthly} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                    <XAxis dataKey="n" tick={{ fontSize: 10, fill: 'var(--t3)' }} tickLine={false} axisLine={false} />
                    <YAxis hide />
                    <Tooltip contentStyle={{ background: 'var(--bg3)', border: '1px solid var(--border2)', borderRadius: 9, fontSize: 12 }} />
                    <Line type="monotone" dataKey="sav" stroke="var(--blue)" strokeWidth={2.5} dot={{ r: 3, fill: 'var(--blue)' }} name="Savings" />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
