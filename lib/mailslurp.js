// Proxy MailSlurp: API key hanya ada di server, tidak pernah dikirim ke browser.
// Key tertanam: repo GitHub WAJIB Private. Env MAILSLURP_API_KEY, kalau ada, lebih diutamakan.
const DEFAULT_KEY = 'sk_ZU9aDoIWrKzBHyJP_KxXQhDgcwqyFfq5nqLZ4vqOdTKzBgeGwNjzXnQ4yyh6rHvNmEwfWZ3LxzP07EtfS';
const ID = '[0-9a-fA-F-]{36}';
// Hanya operasi yang dipakai aplikasi, supaya key tidak bisa dipakai untuk hal lain.
const ALLOWED = [
  ['POST', /^\/inboxes$/],
  ['GET', new RegExp(`^/inboxes/${ID}/emails$`)],
  ['DELETE', new RegExp(`^/inboxes/${ID}$`)],
  ['GET', new RegExp(`^/emails/${ID}$`)],
];

async function mailslurp(method, path) {
  const json = (status, message) => ({ status, body: JSON.stringify({ message }) });
  if (!ALLOWED.some(([m, re]) => m === method && re.test(path))) return json(404, 'Operasi tidak diizinkan');
  const key = process.env.MAILSLURP_API_KEY || DEFAULT_KEY;
  if (!key) return json(500, 'MAILSLURP_API_KEY belum diatur di server');
  try {
    const up = await fetch('https://api.mailslurp.com' + path, {
      method, headers: { 'x-api-key': key, Accept: 'application/json' }, signal: AbortSignal.timeout(12000),
    });
    return { status: up.status, body: up.status === 204 ? '' : await up.text() };
  } catch {
    return json(502, 'MailSlurp tidak terjangkau');
  }
}

module.exports = mailslurp;
