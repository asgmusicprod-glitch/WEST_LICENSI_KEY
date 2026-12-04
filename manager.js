// Admin CLI: node manager.js add 30 | list | revoke WEST-...
const BASE = String(process.env.LICENSE_API_URL || 'http://127.0.0.1:3000').replace(/\/+$/, '');
const ADMIN = process.env.LICENSE_ADMIN_KEY;
if (!ADMIN) {
  console.error('Set LICENSE_ADMIN_KEY in the API manager environment.');
  process.exit(1);
}
async function call(route, body = {}) {
  const r = await fetch(BASE + route, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-admin-key': ADMIN },
    body: JSON.stringify(body)
  });
  const data = await r.json();
  if (!r.ok) throw new Error(data.message || `HTTP ${r.status}`);
  return data;
}
(async () => {
  const [cmd, arg] = process.argv.slice(2);
  try {
    if (cmd === 'add') console.log(await call('/v1/licenses/add', { days: Number(arg) }));
    else if (cmd === 'list') console.log(JSON.stringify(await call('/v1/licenses/list'), null, 2));
    else if (cmd === 'revoke') console.log(await call('/v1/licenses/revoke', { license: arg }));
    else console.log('Usage: node manager.js add <days> | list | revoke <WEST-KEY>');
  } catch (e) {
    console.error('ERROR:', e.message);
    process.exit(1);
  }
})();
