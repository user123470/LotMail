function set_status(text, error = false) {
  $('status').textContent = text;
  $('status').classList.toggle('error', error);
}
function show(view) {
  document.body.dataset.view = view;
  for (const b of document.querySelectorAll('[data-go]')) b.toggleAttribute('aria-current', false), b.dataset.go === view && b.setAttribute('aria-current', 'page');
}
function current() { return accounts.find(a => a.address === active); }

let stop_requested = false;

// Kalau kena limit (429), tunggu makin lama lalu coba lagi.
async function create_one({ base, domain }) {
  if (base === 'mailslurp') return ms_create();
  if (base === 'guerrilla') return gm_create();
  const address = `${random_string(10)}@${domain}`;
  const password = random_string(16);
  for (let attempt = 1; ; attempt++) {
    try {
      const made = await request('/accounts', { method: 'POST', base, retries: 0, body: { address, password } });
      return { address, password, id: made.id, api: base, token: null };  // login saat inbox dibuka
    } catch (e) {
      if (e.status !== 429 || attempt >= 5 || stop_requested) throw e;
      for (let s = Math.min(60, attempt * 15); s > 0 && !stop_requested; s--) {
        set_status(`Server membatasi pembuatan akun. Coba lagi dalam ${s} detik.`);
        await sleep(1000);
      }
      if (stop_requested) throw e;
    }
  }
}

async function create_accounts() {
  if (making) return;
  making = true;
  stop_requested = false;
  $('make').disabled = true;
  $('stop').hidden = false;
  const total = Math.min(1000, Math.max(1, parseInt($('count').value, 10) || 1));
  $('count').value = total;
  let done = 0;
  set_status('Menghubungi server email...');
  const queue = [...PROVIDERS];
  const errors = [];
  let source = null;
  try {
    while (done < total && !stop_requested) {
      try {
        if (!source && (queue[0] === 'mailslurp' || queue[0] === 'guerrilla')) source = { base: queue[0] };
        if (!source) {
          const base = queue[0];
          const domain = members(await request('/domains', { base })).find(d => d.isActive && !d.isPrivate);
          if (!domain) throw new Error('tidak ada domain aktif');
          source = { base, domain: domain.domain };
        }
        accounts.unshift(await create_one(source));
      } catch (e) {
        errors.push(`${queue.shift().replace('https://api.', '')}: ${e.message}`);
        source = null;
        if (!queue.length) throw new Error(errors.join(' | '));
        set_status('Gagal, mencoba server cadangan...');
        continue;
      }
      save();
      done++;
      set_status(`Dibuat ${done} dari ${total} akun...`);
      if (done === 1 || done % 10 === 0) render_accounts();
      await sleep(source.base.includes('mail.gw') ? 2200 : 1000);
    }
    set_status(`${done} akun dibuat.` + (errors.length ? ` Pakai cadangan karena: ${errors.join(' | ')}` : ''));
  } catch (e) {
    set_status(`Akun gagal dibuat (berhasil ${done}). ${e.message}`, true);
  } finally {
    making = false;
    $('make').disabled = false;
    $('stop').hidden = true;
    if (done) { active = accounts[0].address; open_id = null; show('inbox'); }
    render();
    load_inbox(current());
  }
}

async function load_inbox(account) {
  if (!account) return;
  try {
    const list = members(await authed(account, '/messages'));
    if (!accounts.includes(account)) return;  // deleted while loading
    inboxes.set(account.address, list);
    render_accounts();
    if (account.address === active) render_inbox();
  } catch (e) {
    set_status(`Gagal memuat ${account.address}: ${e.message}`, true);
  }
}

function select_account(address) {
  active = address;
  open_id = null;
  reset_delete();
  render();
  show('inbox');
  load_inbox(current());
}

async function open_message(id) {
  const account = current();
  if (!account) return;
  open_id = id;
  show('pesan');
  render_inbox();
  $('view').replaceChildren(empty('Memuat pesan...'));
  try {
    const m = await authed(account, '/messages/' + encodeURIComponent(id));
    if (open_id !== id || active !== account.address) return;  // user moved on
    const html = (m.html && m.html.length) ? [].concat(m.html).join('')
      : `<pre style="white-space:pre-wrap;font-family:sans-serif">${escape_html(m.text || '')}</pre>`;
    const head = document.createElement('div');
    head.id = 'head';
    const title = document.createElement('b');
    title.textContent = m.subject || '(tanpa subjek)';
    const from = document.createElement('div');
    from.textContent = 'Dari: ' + ((m.from && m.from.address) || '-');
    const images = document.createElement('button');
    images.textContent = 'Tampilkan gambar';
    let frame = mail_frame(html, false);
    images.onclick = () => {
      const next = mail_frame(html, true);
      frame.replaceWith(next);
      frame = next;
      images.remove();
    };
    head.append(title, from, images);
    $('view').replaceChildren(head, frame);
    await authed(account, '/messages/' + encodeURIComponent(id),
      { method: 'PATCH', body: { seen: true }, contentType: 'application/merge-patch+json' });
    const item = (inboxes.get(account.address) || []).find(x => x.id === id);
    if (item) item.seen = true;
    render_accounts();
    render_inbox();
  } catch (e) {
    if (open_id === id) $('view').replaceChildren(empty('Gagal membuka pesan: ' + e.message));
  }
}

async function copy(text) {
  try { await navigator.clipboard.writeText(text); set_status('Disalin.'); }
  catch { prompt('Salin manual:', text); }
}

let armed = null;
function reset_delete() { armed = null; $('del').textContent = 'Hapus akun'; }
async function delete_account() {
  const account = current();
  if (!account) return;
  if (armed !== account.address) {
    armed = account.address;
    $('del').textContent = 'Klik lagi untuk hapus';
    return;
  }
  reset_delete();
  try {
    await authed(account, '/accounts/' + encodeURIComponent(account.id), { method: 'DELETE' });
  } catch (e) {
    if (e.status !== 401 && e.status !== 404) { set_status('Gagal menghapus: ' + e.message, true); return; }
  }
  accounts = accounts.filter(a => a !== account);
  inboxes.delete(account.address);
  save();
  if (active === account.address) { active = accounts[0]?.address || null; open_id = null; }
  render();
  set_status('Akun dihapus.');
}

function export_accounts() {
  if (!accounts.length) return set_status('Belum ada akun untuk diekspor.');
  const url = URL.createObjectURL(new Blob([accounts.map(a => `${a.address}:${a.password}`).join('\n')], { type: 'text/plain' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'akun-tempmail.txt';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Every 6 s: the open account plus one other in rotation, to stay under the API rate limit.
async function poll() {
  if (!making && accounts.length && !document.hidden) {
    await load_inbox(current());
    const other = accounts[cursor++ % accounts.length];
    if (other.address !== active) await load_inbox(other);
  }
  setTimeout(poll, 6000);
}

for (const b of document.querySelectorAll('[data-go]')) b.onclick = () => show(b.dataset.go);
function set_theme(t) {
  document.documentElement.dataset.theme = t;
  try { localStorage.setItem('tempmail_theme', t); } catch {}
}
$('theme').onclick = () => {
  const now = document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light');
  set_theme(now === 'dark' ? 'light' : 'dark');
};
try { const t = localStorage.getItem('tempmail_theme'); if (t) set_theme(t); } catch {}
set_status('Siap.');
show('akun');

$('make').onclick = create_accounts;
$('stop').onclick = () => { stop_requested = true; set_status('Menghentikan...'); };
$('search').oninput = render_accounts;
$('export').onclick = export_accounts;
$('copy').onclick = () => active && copy(active);
$('pass').onclick = () => current() && (current().password ? copy(current().password) : set_status('Akun ini tidak pakai password.'));
$('del').onclick = delete_account;
$('refresh').onclick = () => load_inbox(current());

active = accounts[0]?.address || null;
render();
poll();
