try {
  const saved = JSON.parse(localStorage.getItem(STORE_KEY) || '[]');
  if (Array.isArray(saved)) accounts = saved.filter(a => a && a.address && (a.password || a.api === 'guerrilla' || a.api === 'mailslurp'));
} catch { /* storage unavailable or corrupt: start empty */ }

function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(accounts)); }
  catch { set_status('Browser menolak penyimpanan, akun hilang saat tab ditutup.'); }
}
