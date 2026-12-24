// Guerrilla Mail: tanpa password, sesi pakai sid_token. Dipanggil lewat proxy karena tidak mendukung CORS.
async function gm(params) {
  const base = location.protocol === 'file:' ? 'https://api.guerrillamail.com' : '/proxy/gr';
  let res;
  try {
    res = await fetch(`${base}/ajax.php?${new URLSearchParams(params)}`, { credentials: 'omit', signal: AbortSignal.timeout(12000) });
  } catch { throw new Error('Server email tidak terjangkau'); }
  if (!res.ok) throw Object.assign(new Error('HTTP ' + res.status), { status: res.status });
  return res.json();
}

const plain = s => new DOMParser().parseFromString(String(s || ''), 'text/html').documentElement.textContent;
const gm_message = m => ({ id: String(m.mail_id), subject: plain(m.mail_subject), from: { address: plain(m.mail_from) },
  createdAt: m.mail_timestamp * 1000, seen: String(m.mail_read) === '1' });

async function gm_create() {
  const start = await gm({ f: 'get_email_address', lang: 'en' });
  const made = await gm({ f: 'set_email_user', email_user: random_string(10), lang: 'en', sid_token: start.sid_token });
  if (!made.email_addr) throw new Error('alamat tidak diberikan');
  return { address: made.email_addr, password: '', id: made.email_addr, api: 'guerrilla', sid: made.sid_token || start.sid_token };
}

// Sesi bisa kedaluwarsa: kalau alamatnya beda, pasang ulang alamat yang sama.
async function gm_check(account) {
  let data = await gm({ f: 'check_email', seq: 0, sid_token: account.sid });
  if (data.email !== account.address) {
    const again = await gm({ f: 'set_email_user', email_user: account.address.split('@')[0], lang: 'en', sid_token: account.sid });
    account.sid = again.sid_token || account.sid;
    save();
    data = await gm({ f: 'check_email', seq: 0, sid_token: account.sid });
  }
  return data.list || [];
}

async function gm_authed(account, path, { method = 'GET' } = {}) {
  if (method === 'DELETE') return gm({ f: 'forget_me', email_addr: account.address, sid_token: account.sid });
  if (method === 'PATCH') return null;  // fetch_email sudah menandai terbaca
  if (path === '/messages') return (await gm_check(account)).map(gm_message);
  await gm_check(account);
  const m = await gm({ f: 'fetch_email', email_id: decodeURIComponent(path.split('/').pop()), sid_token: account.sid });
  if (!m || !m.mail_id) throw new Error('pesan sudah tidak ada');
  return { ...gm_message(m), html: [m.mail_body] };
}
