const tok = localStorage.tok;
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
export const setTok = t => {
  tok = t;
  t ? localStorage.tok = t : localStorage.removeItem('tok');
};
export const api = async (p, m = 'GET', b) => {
  const r = await fetch(API_BASE + '/api' + p, {
    method: m,
    headers: {
      'Content-Type': 'application/json',
      ...(tok && { Authorization: 'Bearer ' + tok })
    },
    body: b && JSON.stringify(b)
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Error(j.error || 'Something went wrong');
  return j;
};
