import { useState, useEffect } from 'react';
import { incomeAPI, expenseAPI, investmentAPI } from '../utils/api';
import { fmt, MONTHS, PALETTE } from '../utils/helpers';
import { format } from 'date-fns';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { ChartTooltip } from '../components/UI';
import { useAuth } from '../context/AuthContext';

export default function Dashboard() {
  const { user } = useAuth();
  const now = new Date();
  const [data, setData] = useState({ income: 0, expenses: 0, portfolio: 0, savings: 0 });
  const [daily, setDaily] = useState([]);
  const [monthly, setMonthly] = useState([]);
  const [catPie, setCatPie] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { load(); }, []);

  const load = async () => {
    setLoading(true);
    try {
      const m = now.getMonth() + 1, y = now.getFullYear();
      const [incRes, expRes, invRes, dailyRes, monthlyIncRes, monthlyExpRes, catRes] = await Promise.all([
        incomeAPI.getAll({ month: m, year: y }),
        expenseAPI.getAll({ month: m, year: y }),
        investmentAPI.getAll(),
        expenseAPI.getDaily({ month: m, year: y }),
        incomeAPI.getMonthly({ year: y }),
        expenseAPI.getMonthly({ year: y }),
        expenseAPI.getSummary({ month: m, year: y })
      ]);

      const inc = incRes.data.total || 0;
      const exp = expRes.data.total || 0;
      setData({ income: inc, expenses: exp, portfolio: invRes.data.currentValue || 0, savings: inc - exp, portfolioPnL: invRes.data.profitLoss || 0 });

      // Daily chart
      const days = new Date(y, m, 0).getDate();
      const dmap = {};
      (dailyRes.data.daily || []).forEach(d => { dmap[d._id] = d.total; });
      setDaily(Array.from({ length: days }, (_, i) => ({ d: i + 1, amt: dmap[i + 1] || 0 })));

      // Monthly income vs expense
      const imap = {}, emap = {};
      (monthlyIncRes.data.monthly || []).forEach(x => { imap[x._id] = x.total; });
      (monthlyExpRes.data.monthly || []).forEach(x => { emap[x._id] = x.total; });
      setMonthly(MONTHS.map((n, i) => ({ n, inc: imap[i + 1] || 0, exp: emap[i + 1] || 0 })));

      // Expense pie
      setCatPie((catRes.data.summary || []).slice(0, 7).map((s, i) => ({ name: s._id, value: s.total, color: PALETTE[i] })));
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const hr = now.getHours();
  const greet = hr < 12 ? 'morning' : hr < 17 ? 'afternoon' : 'evening';

  if (loading) return <div className="spin-center"><div className="spin spin-lg" /></div>;

  return (
    <div>
      <div className="mb-5">
        <h2 style={{ fontSize: 22, fontWeight: 800 }}>Good {greet}, {user?.name?.split(' ')[0]}! 👋</h2>
        <div className="text-muted fs-13" style={{ marginTop: 4 }}>{format(now, 'EEEE, MMMM d, yyyy')} — Here's your financial overview</div>
      </div>

      {/* Stats */}
      <div className="stats">
        {[
          { icon: '💵', label: 'Monthly Income', val: fmt(data.income), c: 'var(--green)', sub: format(now, 'MMMM yyyy') },
          { icon: '💸', label: 'Monthly Expenses', val: fmt(data.expenses), c: 'var(--red)', sub: format(now, 'MMMM yyyy') },
          { icon: '🏦', label: 'Remaining Balance', val: fmt(data.savings), c: data.savings >= 0 ? 'var(--green)' : 'var(--red)', sub: 'Income - Expenses' },
          { icon: '📈', label: 'Portfolio Value', val: fmt(data.portfolio), c: 'var(--blue)', sub: `P&L: ${data.portfolioPnL >= 0 ? '+' : ''}${fmt(data.portfolioPnL)}` },
        ].map((s, i) => (
          <div key={i} className="stat" style={{ '--c': s.c }}>
            <div className="stat-icon">{s.icon}</div>
            <div className="stat-val" style={{ color: s.c }}>{s.val}</div>
            <div className="stat-label">{s.label}</div>
            <div className="stat-sub">{s.sub}</div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="charts">
        {/* Daily spending */}
        <div className="card">
          <div className="card-title">📅 Daily Spending — {format(now, 'MMMM')}</div>
          <ResponsiveContainer width="100%" height={190}>
            <BarChart data={daily} margin={{ top: 2, right: 2, left: 0, bottom: 0 }}>
              <XAxis dataKey="d" tick={{ fontSize: 10, fill: 'var(--t3)' }} tickLine={false} axisLine={false} interval={4} />
              <YAxis hide />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(77,158,255,.08)' }} />
              <Bar dataKey="amt" fill="var(--green)" radius={[3, 3, 0, 0]} maxBarSize={22} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Income vs Expense */}
        <div className="card">
          <div className="card-title">📊 Income vs Expenses — {now.getFullYear()}</div>
          <ResponsiveContainer width="100%" height={190}>
            <BarChart data={monthly} margin={{ top: 2, right: 2, left: 0, bottom: 0 }}>
              <XAxis dataKey="n" tick={{ fontSize: 10, fill: 'var(--t3)' }} tickLine={false} axisLine={false} />
              <YAxis hide />
              <Tooltip contentStyle={{ background: 'var(--bg3)', border: '1px solid var(--border2)', borderRadius: 9, fontSize: 12 }} />
              <Bar dataKey="inc" fill="var(--green)" name="Income" radius={[3, 3, 0, 0]} maxBarSize={14} />
              <Bar dataKey="exp" fill="var(--red)" name="Expenses" radius={[3, 3, 0, 0]} maxBarSize={14} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Expense pie */}
        {catPie.length > 0 && (
          <div className="card">
            <div className="card-title">🗂️ Expense Categories — {format(now, 'MMMM')}</div>
            <div className="flex" style={{ alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <ResponsiveContainer width={150} height={150}>
                <PieChart>
                  <Pie data={catPie} cx="50%" cy="50%" innerRadius={42} outerRadius={70} dataKey="value" paddingAngle={2}>
                    {catPie.map((e, i) => <Cell key={i} fill={e.color} />)}
                  </Pie>
                  <Tooltip formatter={v => fmt(v)} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ flex: 1, minWidth: 110 }}>
                {catPie.slice(0, 6).map((d, i) => (
                  <div key={i} className="flex justify-between items-center mb-2">
                    <div className="flex items-center gap-2 fs-12">
                      <span style={{ width: 7, height: 7, borderRadius: '50%', background: d.color, flexShrink: 0 }} />
                      <span className="text-muted">{d.name}</span>
                    </div>
                    <span className="font-mono fs-12 fw-bold">{fmt(d.value)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Monthly trend line */}
        <div className="card">
          <div className="card-title">📉 Financial Trend — {now.getFullYear()}</div>
          <ResponsiveContainer width="100%" height={190}>
            <LineChart data={monthly} margin={{ top: 2, right: 2, left: 0, bottom: 0 }}>
              <XAxis dataKey="n" tick={{ fontSize: 10, fill: 'var(--t3)' }} tickLine={false} axisLine={false} />
              <YAxis hide />
              <Tooltip contentStyle={{ background: 'var(--bg3)', border: '1px solid var(--border2)', borderRadius: 9, fontSize: 12 }} />
              <Line type="monotone" dataKey="inc" stroke="var(--green)" strokeWidth={2} dot={{ r: 3, fill: 'var(--green)' }} name="Income" />
              <Line type="monotone" dataKey="exp" stroke="var(--red)" strokeWidth={2} dot={{ r: 3, fill: 'var(--red)' }} name="Expenses" />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
