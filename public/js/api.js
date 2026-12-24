// Jalur cadangan lewat server sendiri, dipakai kalau browser tidak bisa menjangkau API langsung.
const PROXY = { 'https://api.mail.tm': '/proxy/tm', 'https://api.mail.gw': '/proxy/gw' };

async function send(base, path, init) {
  const go = url => fetch(url, { ...init, signal: AbortSignal.timeout(12000) });
  try { return await go(base + path); }
  catch (e) {
    if (!PROXY[base] || location.protocol === 'file:') throw new Error('Server email tidak terjangkau');
    const res = await go(PROXY[base] + path).catch(() => null);
    if (!res) throw new Error('Server email tidak terjangkau');
    return res;
  }
}

async function request(path, { method = 'GET', body, token, contentType = 'application/json', retries = 3, base = 'https://api.mail.tm' } = {}) {
  const headers = { Accept: 'application/ld+json' };
  if (body) headers['Content-Type'] = contentType;
  if (token) headers.Authorization = 'Bearer ' + token;
  const res = await send(base, path, { method, headers, body: body && JSON.stringify(body) });
  if (res.status === 429 && retries > 0) {
    await sleep(1500);
    return request(path, { method, body, token, contentType, retries: retries - 1, base });
  }
  if (!res.ok) {
    const info = await res.json().catch(() => ({}));
    const detail = info['hydra:description'] || info.detail || info.message || '';
    throw Object.assign(new Error(`HTTP ${res.status} ${detail}`.trim()), { status: res.status });
  }
  return res.status === 204 ? null : res.json();
}

// Token can expire: log in again once on 401.
async function authed(account, path, options = {}) {
  if (account.api === 'guerrilla') return gm_authed(account, path, options);
  if (account.api === 'mailslurp') return ms_authed(account, path, options);
  const base = account.api || 'https://api.mail.tm';
  options = { ...options, base };
  try {
    return await request(path, { ...options, token: account.token });
  } catch (e) {
    if (e.status !== 401) throw e;
    account.token = (await request('/token', { method: 'POST', base,
      body: { address: account.address, password: account.password } })).token;
    save();
    return request(path, { ...options, token: account.token });
  }
}

const members = data => Array.isArray(data) ? data : (data && data['hydra:member']) || [];

function random_string(length) {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  return Array.from(crypto.getRandomValues(new Uint32Array(length)), n => chars[n % chars.length]).join('');
}
