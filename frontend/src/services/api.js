// src/services/api.js
const BASE = process.env.REACT_APP_API_URL || '/api/v1';

const getToken = () => localStorage.getItem('wbms_token');

const headers = (extra = {}) => ({
  'Content-Type': 'application/json',
  ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {}),
  ...extra,
});

const handle = async (res) => {
  const text = await res.text();
  try {
    const data = text ? JSON.parse(text) : {};
    if (!res.ok) throw new Error(data.message || `HTTP ${res.status}: ${text}`);
    return data;
  } catch (err) {
    if (!res.ok) throw new Error(text || `HTTP ${res.status}`);
    return text;
  }
};

export const api = {
  get:    (url, params) => {
    const qs = params ? '?' + new URLSearchParams(params).toString() : '';
    return fetch(`${BASE}${url}${qs}`, { headers: headers() }).then(handle);
  },
  post:   (url, body) => fetch(`${BASE}${url}`, { method:'POST',   headers: headers(), body: JSON.stringify(body) }).then(handle),
  put:    (url, body) => fetch(`${BASE}${url}`, { method:'PUT',    headers: headers(), body: JSON.stringify(body) }).then(handle),
  delete: (url)       => fetch(`${BASE}${url}`, { method:'DELETE', headers: headers() }).then(handle),
};
