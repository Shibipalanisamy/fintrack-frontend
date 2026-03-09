import { useState, useEffect } from 'react';
import { investmentAPI } from '../utils/api';
import { fmt, fmtDate, fmtDateInput, today, PALETTE } from '../utils/helpers';
import { Modal, ConfirmDelete } from '../components/UI';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import toast from 'react-hot-toast';

function InvForm({ item, onSave, onClose }) {
  const [f, setF] = useState({
    stockName: '', tickerSymbol: '', purchaseDate: today(),
    purchasePrice: '', quantity: '', currentPrice: '', broker: '', notes: '',
    ...item ? { ...item, purchaseDate: fmtDateInput(item.purchaseDate) } : {}
  });
  const [loading, setLoading] = useState(false);
  const ch = e => setF(p => ({ ...p, [e.target.name]: e.target.value }));
  const submit = async e => {
    e.preventDefault(); setLoading(true);
    try { await onSave({ ...f, purchasePrice: parseFloat(f.purchasePrice), quantity: parseFloat(f.quantity), currentPrice: parseFloat(f.currentPrice || f.purchasePrice) }); }
    finally { setLoading(false); }
  };
  return (
    <form onSubmit={submit}>
      <div className="frow">
        <div className="fg"><label className="fl">Stock Name</label><input className="fi" name="stockName" value={f.stockName} onChange={ch} placeholder="e.g. Reliance Industries" required /></div>
        <div className="fg"><label className="fl">Ticker Symbol</label><input className="fi" name="tickerSymbol" value={f.tickerSymbol} onChange={ch} placeholder="e.g. RELIANCE" required /></div>
      </div>
      <div className="frow">
        <div className="fg"><label className="fl">Purchase Date</label><input className="fi" type="date" name="purchaseDate" value={f.purchaseDate} onChange={ch} required /></div>
        <div className="fg"><label className="fl">Quantity</label><input className="fi" type="number" name="quantity" value={f.quantity} onChange={ch} placeholder="0" min="0" step="0.001" required /></div>
      </div>
      <div className="frow">
        <div className="fg"><label className="fl">Purchase Price (₹)</label><input className="fi" type="number" name="purchasePrice" value={f.purchasePrice} onChange={ch} placeholder="0.00" step="0.01" min="0" required /></div>
        <div className="fg"><label className="fl">Current Price (₹)</label><input className="fi" type="number" name="currentPrice" value={f.currentPrice} onChange={ch} placeholder="Leave blank = purchase price" step="0.01" min="0" /></div>
      </div>
      <div className="fg"><label className="fl">Broker (optional)</label><input className="fi" name="broker" value={f.broker} onChange={ch} placeholder="e.g. Zerodha, Groww..." /></div>
      <div className="fg"><label className="fl">Notes (optional)</label><textarea className="fta" name="notes" value={f.notes} onChange={ch} rows={2} /></div>
      <div className="modal-foot">
        <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
        <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? <span className="spin" /> : null}{item ? 'Save Changes' : 'Add Investment'}</button>
      </div>
    </form>
  );
}

export default function PortfolioPage() {
  const [investments, setInvestments] = useState([]);
  const [summary, setSummary] = useState({ totalInvested: 0, currentValue: 0, profitLoss: 0 });
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [edit, setEdit] = useState(null);
  const [delId, setDelId] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await investmentAPI.getAll();
      setInvestments(res.data.investments || []);
      setSummary({ totalInvested: res.data.totalInvested || 0, currentValue: res.data.currentValue || 0, profitLoss: res.data.profitLoss || 0 });
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const save = async data => {
    try {
      if (edit) { await investmentAPI.update(edit._id, data); toast.success('Updated!'); }
      else { await investmentAPI.create(data); toast.success('Investment added!'); }
      setModal(false); setEdit(null); load();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };

  const del = async () => {
    try { await investmentAPI.delete(delId); toast.success('Deleted'); setDelId(null); load(); }
    catch { toast.error('Failed'); }
  };

  const pnlPct = summary.totalInvested > 0 ? ((summary.profitLoss / summary.totalInvested) * 100).toFixed(2) : 0;
  const pieData = investments.slice(0, 8).map((inv, i) => ({ name: inv.tickerSymbol, value: inv.currentValue, color: PALETTE[i] }));

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="page-title">📈 Portfolio</div>
          <div className="page-sub">{investments.length} holdings</div>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => { setEdit(null); setModal(true); }}>+ Add Investment</button>
      </div>

      {/* Summary stats */}
      <div className="stats">
        {[
          { icon: '💰', label: 'Total Invested', val: fmt(summary.totalInvested), c: 'var(--blue)' },
          { icon: '📊', label: 'Current Value', val: fmt(summary.currentValue), c: 'var(--green)' },
          { icon: summary.profitLoss >= 0 ? '📈' : '📉', label: 'Total P&L', val: `${summary.profitLoss >= 0 ? '+' : ''}${fmt(summary.profitLoss)}`, c: summary.profitLoss >= 0 ? 'var(--green)' : 'var(--red)', sub: `${summary.profitLoss >= 0 ? '+' : ''}${pnlPct}% return` },
        ].map((s, i) => (
          <div key={i} className="stat" style={{ '--c': s.c }}>
            <div className="stat-icon">{s.icon}</div>
            <div className="stat-val" style={{ color: s.c }}>{s.val}</div>
            <div className="stat-label">{s.label}</div>
            {s.sub && <div className="stat-sub">{s.sub}</div>}
          </div>
        ))}
      </div>

      {/* Allocation chart */}
      {pieData.length > 0 && (
        <div className="charts mb-5">
          <div className="card">
            <div className="card-title">🥧 Portfolio Allocation</div>
            <div className="flex" style={{ alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <ResponsiveContainer width={160} height={160}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={45} outerRadius={75} dataKey="value" paddingAngle={2}>
                    {pieData.map((e, i) => <Cell key={i} fill={e.color} />)}
                  </Pie>
                  <Tooltip formatter={v => fmt(v)} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ flex: 1, minWidth: 140 }}>
                {pieData.map((d, i) => {
                  const pct = summary.currentValue > 0 ? (d.value / summary.currentValue * 100).toFixed(1) : 0;
                  return (
                    <div key={i} className="flex justify-between items-center mb-2">
                      <div className="flex items-center gap-2 fs-12">
                        <span style={{ width: 7, height: 7, borderRadius: '50%', background: d.color, flexShrink: 0 }} />
                        <span className="text-muted">{d.name}</span>
                      </div>
                      <span className="font-mono fs-12 fw-bold">{pct}%</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Holdings table */}
      {loading ? <div className="spin-center"><div className="spin spin-lg" /></div>
        : investments.length === 0 ? (
          <div className="card"><div className="empty"><div className="empty-icon">📈</div><div className="empty-title">No investments yet</div></div></div>
        ) : (
          <div className="tbl-wrap">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Stock</th><th>Ticker</th><th>Qty</th><th>Buy Price</th><th>Cur. Price</th>
                  <th style={{ textAlign: 'right' }}>Invested</th><th style={{ textAlign: 'right' }}>Value</th>
                  <th style={{ textAlign: 'right' }}>P&L</th><th style={{ textAlign: 'center' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {investments.map(inv => {
                  const pl = inv.profitLoss;
                  const plPct = inv.profitLossPct;
                  return (
                    <tr key={inv._id}>
                      <td className="fw-bold">{inv.stockName}</td>
                      <td><span className="badge badge-b font-mono">{inv.tickerSymbol}</span></td>
                      <td className="font-mono">{inv.quantity}</td>
                      <td className="font-mono">{fmt(inv.purchasePrice)}</td>
                      <td className="font-mono">{fmt(inv.currentPrice || inv.purchasePrice)}</td>
                      <td style={{ textAlign: 'right' }}><span className="amt amt-b">{fmt(inv.totalInvested)}</span></td>
                      <td style={{ textAlign: 'right' }}><span className="amt amt-g">{fmt(inv.currentValue)}</span></td>
                      <td style={{ textAlign: 'right' }}>
                        <span className={`amt ${pl >= 0 ? 'amt-g' : 'amt-r'}`}>{pl >= 0 ? '+' : ''}{fmt(pl)}</span>
                        <div className="fs-11 text-dim">{pl >= 0 ? '+' : ''}{plPct}%</div>
                      </td>
                      <td><div className="actions" style={{ justifyContent: 'center' }}>
                        <button className="btn-icon" onClick={() => { setEdit(inv); setModal(true); }}>✏️</button>
                        <button className="btn-icon" onClick={() => setDelId(inv._id)}>🗑️</button>
                      </div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

      {modal && <Modal title={edit ? '✏️ Edit Investment' : '➕ Add Investment'} onClose={() => { setModal(false); setEdit(null); }}><InvForm item={edit} onSave={save} onClose={() => { setModal(false); setEdit(null); }} /></Modal>}
      {delId && <ConfirmDelete onConfirm={del} onCancel={() => setDelId(null)} />}
    </div>
  );
}
