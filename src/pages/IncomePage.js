import { useState, useEffect, useCallback } from 'react';
import { incomeAPI, categoryAPI } from '../utils/api';
import { fmt, fmtDate, fmtDateInput, today, MONTHS } from '../utils/helpers';
import { Modal, ConfirmDelete, MonthYearFilter } from '../components/UI';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

function IncomeForm({ item, cats, onSave, onClose }) {
  const [f, setF] = useState({ date: today(), category: cats[0]?.name || 'Salary', amount: '', notes: '', ...item ? { ...item, date: fmtDateInput(item.date) } : {} });
  const [loading, setLoading] = useState(false);
  const ch = e => setF(p => ({ ...p, [e.target.name]: e.target.value }));
  const submit = async e => {
    e.preventDefault(); setLoading(true);
    try { await onSave({ ...f, amount: parseFloat(f.amount) }); }
    finally { setLoading(false); }
  };
  return (
    <form onSubmit={submit}>
      <div className="frow">
        <div className="fg"><label className="fl">Date</label><input className="fi" type="date" name="date" value={f.date} onChange={ch} required max={today()} /></div>
        <div className="fg"><label className="fl">Amount (₹)</label><input className="fi" type="number" name="amount" value={f.amount} onChange={ch} placeholder="0.00" step="0.01" min="0" required /></div>
      </div>
      <div className="fg">
        <label className="fl">Category</label>
        <select className="fs" name="category" value={f.category} onChange={ch}>
          {cats.map(c => <option key={c._id} value={c.name}>{c.name}</option>)}
        </select>
      </div>
      <div className="fg"><label className="fl">Notes (optional)</label><textarea className="fta" name="notes" value={f.notes} onChange={ch} placeholder="Any notes..." rows={2} /></div>
      <div className="modal-foot">
        <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
        <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? <span className="spin" /> : null}{item ? 'Save Changes' : 'Add Income'}</button>
      </div>
    </form>
  );
}

export default function IncomePage() {
  const now = new Date();
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [cats, setCats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // null | 'add' | 'edit'
  const [edit, setEdit] = useState(null);
  const [delId, setDelId] = useState(null);
  const [search, setSearch] = useState('');
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [iRes, cRes] = await Promise.all([
        incomeAPI.getAll({ month, year, search: search || undefined }),
        categoryAPI.getAll({ type: 'income' })
      ]);
      setItems(iRes.data.income || []);
      setTotal(iRes.data.total || 0);
      setCats(cRes.data.categories || []);
    } catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  }, [month, year, search]);

  useEffect(() => { const t = setTimeout(load, search ? 350 : 0); return () => clearTimeout(t); }, [load]);

  const save = async (data) => {
    try {
      if (edit) { await incomeAPI.update(edit._id, data); toast.success('Updated!'); }
      else { await incomeAPI.create(data); toast.success('Income added!'); }
      setModal(null); setEdit(null); load();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };

  const del = async () => {
    try { await incomeAPI.delete(delId); toast.success('Deleted'); setDelId(null); load(); }
    catch { toast.error('Failed to delete'); }
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="page-title">💵 Income</div>
          <div className="page-sub">{items.length} records • Total: <span className="amt amt-g">{fmt(total)}</span></div>
        </div>
        <div className="flex gap-2">
          <MonthYearFilter month={month} year={year} setMonth={setMonth} setYear={setYear} />
          <button className="btn btn-primary btn-sm" onClick={() => { setEdit(null); setModal('add'); }}>+ Add Income</button>
        </div>
      </div>

      <div className="filters">
        <div className="search" style={{ flex: 1, minWidth: 200 }}>
          <span className="si">🔍</span>
          <input placeholder="Search income..." value={search} onChange={e => setSearch(e.target.value)} />
          {search && <button onClick={() => setSearch('')} className="btn-ghost" style={{ fontSize: 15 }}>✕</button>}
        </div>
      </div>

      {loading ? <div className="spin-center"><div className="spin spin-lg" /></div>
        : items.length === 0 ? (
          <div className="card"><div className="empty"><div className="empty-icon">💵</div><div className="empty-title">No income records found</div></div></div>
        ) : (
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>Date</th><th>Category</th><th>Notes</th><th style={{ textAlign: 'right' }}>Amount</th><th style={{ textAlign: 'center' }}>Actions</th></tr></thead>
              <tbody>
                {items.map(i => (
                  <tr key={i._id}>
                    <td className="font-mono fs-12 text-muted">{fmtDate(i.date)}</td>
                    <td><span className="badge badge-g">{i.category}</span></td>
                    <td className="text-muted fs-13" style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{i.notes || '—'}</td>
                    <td style={{ textAlign: 'right' }}><span className="amt amt-g">{fmt(i.amount)}</span></td>
                    <td><div className="actions" style={{ justifyContent: 'center' }}>
                      <button className="btn-icon" onClick={() => { setEdit(i); setModal('edit'); }}>✏️</button>
                      <button className="btn-icon" onClick={() => setDelId(i._id)}>🗑️</button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
              <tfoot><tr>
                <td colSpan={3} style={{ padding: '11px 14px' }} className="text-muted fs-12">TOTAL ({items.length} records)</td>
                <td style={{ textAlign: 'right', padding: '11px 14px' }}><span className="amt amt-g fw-800" style={{ fontSize: 15 }}>{fmt(total)}</span></td>
                <td />
              </tr></tfoot>
            </table>
          </div>
        )}

      {modal && (
        <Modal title={modal === 'add' ? '➕ Add Income' : '✏️ Edit Income'} onClose={() => { setModal(null); setEdit(null); }}>
          <IncomeForm item={edit} cats={cats} onSave={save} onClose={() => { setModal(null); setEdit(null); }} />
        </Modal>
      )}
      {delId && <ConfirmDelete onConfirm={del} onCancel={() => setDelId(null)} />}
    </div>
  );
}
