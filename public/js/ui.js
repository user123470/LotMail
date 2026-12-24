function make_row(title, subtitle, on, click) {
  const b = document.createElement('button');
  b.className = 'row' + (on ? ' on' : '');
  const strong = document.createElement('b');
  const small = document.createElement('small');
  strong.textContent = title;
  small.textContent = subtitle;
  b.append(strong, small);
  b.onclick = click;
  return b;
}
function empty(text) {
  const d = document.createElement('div');
  d.className = 'empty';
  d.textContent = text;
  return d;
}

function render_accounts() {
  const query = $('search').value.trim().toLowerCase();
  $('total').textContent = `${accounts.length} akun`;
  $('accounts').replaceChildren(...accounts.filter(a => a.address.includes(query)).map(a => {
    const unread = (inboxes.get(a.address) || []).filter(m => !m.seen).length;
    const row = make_row(a.address, unread ? `${unread} belum dibaca` : 'Tidak ada pesan baru',
      a.address === active, () => select_account(a.address));
    if (unread) row.classList.add('unread');
    return row;
  }));
  if (!accounts.length) $('accounts').append(empty('Belum ada akun. Isi jumlah lalu ketuk Buat akun.'));
}

function render_inbox() {
  $('address').textContent = active || 'Belum ada akun dipilih';
  for (const id of ['copy', 'pass', 'refresh', 'del']) $(id).disabled = !active;
  const list = inboxes.get(active) || [];
  $('inbox').replaceChildren(...list.map(m => {
    const from = (m.from && (m.from.name || m.from.address)) || 'Tanpa pengirim';
    const row = make_row(m.subject || '(tanpa subjek)', `${from}, ${new Date(m.createdAt).toLocaleString('id-ID')}`,
      m.id === open_id, () => open_message(m.id));
    if (!m.seen) row.classList.add('unread');
    return row;
  }));
  if (!list.length) $('inbox').append(empty(active ? 'Inbox masih kosong. Email baru muncul otomatis.' : 'Pilih akun dulu.'));
}

function render() {
  render_accounts();
  render_inbox();
  if (!open_id) $('view').replaceChildren(empty('Pilih pesan di Inbox untuk membacanya.'));
}

// Email HTML is untrusted: sandboxed frame without scripts; remote images blocked until requested.
function mail_frame(html, images) {
  const frame = document.createElement('iframe');
  frame.sandbox = 'allow-popups allow-popups-to-escape-sandbox';
  const img = images ? 'data: https:' : 'data:';
  frame.srcdoc = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src ${img}">` +
    `<meta name="referrer" content="no-referrer"><base target="_blank">` + html;
  return frame;
}
function escape_html(text) {
  return text.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
}
