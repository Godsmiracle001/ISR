const API_URL = process.env.REACT_APP_API_URL || "http://localhost:4000";

export async function login({ username, password }) {
  const res = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function fetchReports({ camp, from, to }) {
  const params = new URLSearchParams();
  if (camp) params.append('camp', camp);
  if (from) params.append('from', from);
  if (to) params.append('to', to);

  const res = await fetch(`${API_URL}/reports?${params.toString()}`);
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}

export async function submitReport(data) {
  const res = await fetch(`${API_URL}/reports`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(await res.text());
  return res.json();
}
