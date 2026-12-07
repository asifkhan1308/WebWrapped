export const fmtDate = (ts: number | null) =>
  ts ? new Date(ts).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
export const fmtNum = (n: number) => n.toLocaleString();
