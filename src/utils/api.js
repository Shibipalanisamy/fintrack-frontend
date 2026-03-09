import axios from 'axios';

const API = axios.create({
  baseURL: process.env.REACT_APP_API_URL || 'http://localhost:5000/api'
});

API.interceptors.request.use(cfg => {
  const token = localStorage.getItem('token');
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});

API.interceptors.response.use(r => r, err => {
  if (err.response?.status === 401) {
    localStorage.clear();
    window.location.href = '/login';
  }
  return Promise.reject(err);
});

export const authAPI = {
  register: d => API.post('/auth/register', d),
  login: d => API.post('/auth/login', d),
  me: () => API.get('/auth/me')
};

export const incomeAPI = {
  getAll: p => API.get('/income', { params: p }),
  getSummary: p => API.get('/income/summary', { params: p }),
  getMonthly: p => API.get('/income/monthly', { params: p }),
  create: d => API.post('/income', d),
  update: (id, d) => API.put(`/income/${id}`, d),
  delete: id => API.delete(`/income/${id}`)
};

export const expenseAPI = {
  getAll: p => API.get('/expenses', { params: p }),
  getSummary: p => API.get('/expenses/summary', { params: p }),
  getDaily: p => API.get('/expenses/daily', { params: p }),
  getMonthly: p => API.get('/expenses/monthly', { params: p }),
  create: d => API.post('/expenses', d),
  update: (id, d) => API.put(`/expenses/${id}`, d),
  delete: id => API.delete(`/expenses/${id}`)
};

export const investmentAPI = {
  getAll: () => API.get('/investments'),
  create: d => API.post('/investments', d),
  update: (id, d) => API.put(`/investments/${id}`, d),
  delete: id => API.delete(`/investments/${id}`)
};

export const categoryAPI = {
  getAll: p => API.get('/categories', { params: p }),
  create: d => API.post('/categories', d),
  update: (id, d) => API.put(`/categories/${id}`, d),
  delete: id => API.delete(`/categories/${id}`)
};

export const csvAPI = {
  upload: (type, file) => {
    const fd = new FormData();
    fd.append('file', file);
    return API.post(`/upload-csv/${type}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  export: (type, params) => {
    const q = params ? '?' + new URLSearchParams(params).toString() : '';
    window.open(`${API.defaults.baseURL}/export-csv/${type}${q}&token=${localStorage.getItem('token')}`);
  }
};

export default API;
