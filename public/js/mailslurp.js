// MailSlurp: tanpa password. Semua panggilan lewat /proxy/ms (key ditambahkan di server).
async function ms(path, method = 'GET') {
  if (location.protocol === 'file:') throw new Error('MailSlurp butuh server (npm start atau Vercel)');
  let res;
  try { res = await fetch('/proxy/ms' + path, { method, signal: AbortSignal.timeout(15000) }); }
  catch { throw new Error('Server email tidak terjangkau'); }
  if (!res.ok) {
    const info = await res.json().catch(() => ({}));
    throw Object.assign(new Error(`HTTP ${res.status} ${info.message || ''}`.trim()), { status: res.status });
  }
  const text = await res.text();
  return text ? JSON.parse(text) : null;
}

const ms_message = m => ({ id: m.id, subject: m.subject || '', from: { address: m.from || '' },
  createdAt: m.createdAt, seen: !!m.read });

async function ms_create() {
  const inbox = await ms('/inboxes', 'POST');
  if (!inbox || !inbox.emailAddress) throw new Error('alamat tidak diberikan');
  return { address: inbox.emailAddress, password: '', id: inbox.id, api: 'mailslurp' };
}

async function ms_authed(account, path, { method = 'GET' } = {}) {
  if (method === 'DELETE') return ms('/inboxes/' + account.id, 'DELETE');
  if (method === 'PATCH') return null;  // membuka email sudah menandai terbaca
  if (path === '/messages') {
    const list = await ms(`/inboxes/${account.id}/emails`);
    return (list || []).map(ms_message).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }
  const m = await ms('/emails/' + path.split('/').pop());
  return { ...ms_message(m), ...(m.isHTML ? { html: [m.body || ''] } : { text: m.body || '' }) };
}
