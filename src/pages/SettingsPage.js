import { useState, useEffect, useRef } from 'react';
import { categoryAPI, csvAPI } from '../utils/api';
import { PALETTE } from '../utils/helpers';
import { Modal, ConfirmDelete } from '../components/UI';
import toast from 'react-hot-toast';

function CatSection({ type, label, emoji }) {
  const [cats, setCats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [edit, setEdit] = useState(null);
  const [delId, setDelId] = useState(null);
  const [form, setForm] = useState({ name: '', color: PALETTE[0] });

  const load = async () => {
    setLoading(true);
    try { const res = await categoryAPI.getAll({ type }); setCats(res.data.categories || []); }
    catch { toast.error('Failed to load'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!form.name.trim()) return toast.error('Name is required');
    try {
      if (edit) { await categoryAPI.update(edit._id, form); toast.success('Updated!'); }
      else { await categoryAPI.create({ ...form, type }); toast.success('Category added!'); }
      setModal(false); setEdit(null); setForm({ name: '', color: PALETTE[0] }); load();
    } catch (err) { toast.error(err.response?.data?.error || 'Failed'); }
  };

  const del = async () => {
    try { await categoryAPI.delete(delId); toast.success('Deleted'); setDelId(null); load(); }
    catch { toast.error('Failed'); }
  };

  return (
    <div className="card mb-4">
      <div className="flex justify-between items-center mb-4">
        <div className="card-title" style={{ marginBottom: 0 }}>{emoji} {label} Categories</div>
        <button className="btn btn-primary btn-sm" onClick={() => { setEdit(null); setForm({ name: '', color: PALETTE[0] }); setModal(true); }}>+ Add</button>
      </div>
      {loading ? <div className="text-muted fs-13">Loading...</div> : (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {cats.map(c => (
            <div key={c._id} className="flex items-center gap-2" style={{ background: 'var(--bg4)', border: '1px solid var(--border)', borderRadius: 999, padding: '5px 12px 5px 8px' }}>
              <span style={{ width: 10, height: 10, borderRadius: '50%', background: c.color, flexShrink: 0 }} />
              <span style={{ fontSize: 13, fontWeight: 500 }}>{c.name}</span>
              {c.isDefault && <span className="badge badge-b fs-11" style={{ padding: '1px 6px' }}>default</span>}
              <button className="btn-ghost" style={{ padding: '0 2px', fontSize: 13 }} onClick={() => { setEdit(c); setForm({ name: c.name, color: c.color }); setModal(true); }}>✏️</button>
              {!c.isDefault && <button className="btn-ghost" style={{ padding: '0 2px', fontSize: 13 }} onClick={() => setDelId(c._id)}>🗑️</button>}
            </div>
          ))}
        </div>
      )}

      {modal && (
        <Modal title={edit ? `✏️ Edit Category` : `➕ New ${label} Category`} onClose={() => { setModal(false); setEdit(null); }}>
          <div className="fg"><label className="fl">Category Name</label><input className="fi" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="e.g. Rent, Bonus..." autoFocus /></div>
          <div className="fg">
            <label className="fl">Color</label>
            <div className="flex" style={{ flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
              {PALETTE.map(c => (
                <button key={c} onClick={() => setForm(p => ({ ...p, color: c }))} style={{ width: 24, height: 24, borderRadius: '50%', background: c, border: form.color === c ? '3px solid var(--t1)' : '2px solid transparent', cursor: 'pointer' }} />
              ))}
            </div>
          </div>
          <div className="modal-foot">
            <button className="btn btn-secondary" onClick={() => { setModal(false); setEdit(null); }}>Cancel</button>
            <button className="btn btn-primary" onClick={save}>Save</button>
          </div>
        </Modal>
      )}
      {delId && <ConfirmDelete onConfirm={del} onCancel={() => setDelId(null)} />}
    </div>
  );
}

function CsvImport() {
  const [type, setType] = useState('expenses');
  const [loading, setLoading] = useState(false);
  const fileRef = useRef();

  const handle = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setLoading(true);
    try {
      const res = await csvAPI.upload(type, file);
      toast.success(`Imported ${res.data.inserted} records!`);
      if (res.data.errors?.length) toast.error(`${res.data.errors.length} rows had errors`);
    } catch (err) { toast.error(err.response?.data?.error || 'Import failed'); }
    finally { setLoading(false); fileRef.current.value = ''; }
  };

  const exportData = (t) => {
    const base = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
    const token = localStorage.getItem('token');
    window.open(`${base}/export-csv/${t}?token=${token}`);
  };

  return (
    <div className="card mb-4">
      <div className="card-title">📂 CSV Import / Export</div>

      <div className="mb-4">
        <div className="fl mb-2">Import Data</div>
        <div className="flex gap-2" style={{ flexWrap: 'wrap', alignItems: 'center' }}>
          <select className="fs btn-sm" value={type} onChange={e => setType(e.target.value)}>
            <option value="expenses">Expenses</option>
            <option value="income">Income</option>
            <option value="investments">Investments</option>
          </select>
          <input ref={fileRef} type="file" accept=".csv" onChange={handle} style={{ display: 'none' }} />
          <button className="btn btn-secondary btn-sm" onClick={() => fileRef.current.click()} disabled={loading}>
            {loading ? <span className="spin" /> : '📤'} Upload CSV
          </button>
        </div>
        <div className="text-dim fs-12" style={{ marginTop: 8 }}>
          <strong>Expense CSV format:</strong> date, category, itemName, amount, notes<br />
          <strong>Income CSV format:</strong> date, category, amount, notes<br />
          <strong>Investment CSV format:</strong> stockName, tickerSymbol, purchaseDate, purchasePrice, quantity, currentPrice, broker, notes
        </div>
      </div>

      <div className="divider" />

      <div>
        <div className="fl mb-2">Export Data</div>
        <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => exportData('expenses')}>⬇️ Export Expenses</button>
          <button className="btn btn-secondary btn-sm" onClick={() => exportData('income')}>⬇️ Export Income</button>
          <button className="btn btn-secondary btn-sm" onClick={() => exportData('investments')}>⬇️ Export Portfolio</button>
        </div>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <div>
      <div className="page-head">
        <div>
          <div className="page-title">⚙️ Settings</div>
          <div className="page-sub">Manage categories and data</div>
        </div>
      </div>
      <CsvImport />
      <CatSection type="income" label="Income" emoji="💵" />
      <CatSection type="expense" label="Expense" emoji="💸" />
    </div>
  );
}
