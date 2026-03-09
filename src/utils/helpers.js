import { format } from 'date-fns';

export const fmt = (n) => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', minimumFractionDigits: 0, maximumFractionDigits: 2
}).format(n || 0);

export const fmtDate = (d) => format(new Date(d), 'dd MMM yyyy');
export const fmtDateInput = (d) => format(new Date(d), 'yyyy-MM-dd');
export const today = () => format(new Date(), 'yyyy-MM-dd');

export const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

export const PALETTE = [
  '#f97316','#22c55e','#93c5fd','#a78bfa','#fbbf24','#fb923c',
  '#f43f5e','#d8b4fe','#38bdf8','#fb7185','#6ee7b7','#94a3b8',
  '#10d98a','#3b9eed','#e879f9','#facc15','#4ade80','#60a5fa'
];

export const downloadCSV = (data, filename) => {
  const blob = new Blob([data], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click();
  document.body.removeChild(a); URL.revokeObjectURL(url);
};
