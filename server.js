// WEST License API - Node.js 18+
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = Number(process.env.PORT || 3000);
const ADMIN_KEY = process.env.LICENSE_ADMIN_KEY;
const DB_FILE = process.env.LICENSE_DB_FILE || path.join(__dirname, 'licenses.json');

if (!ADMIN_KEY) {
  console.error('Set LICENSE_ADMIN_KEY before starting the API.');
  process.exit(1);
}

function readDb() {
  try { return JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); }
  catch { return { licenses: [] }; }
}
function writeDb(db) {
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), { mode: 0o600 });
  fs.renameSync(tmp, DB_FILE);
}
function send(res, code, body) {
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', chunk => {
      raw += chunk;
      if (raw.length > 16384) reject(new Error('Payload too large'));
    });
    req.on('end', () => {
      try { resolve(JSON.parse(raw || '{}')); } catch { reject(new Error('Invalid JSON')); }
    });
    req.on('error', reject);
  });
}
function safeEqual(a, b) {
  const aa = Buffer.from(String(a || ''));
  const bb = Buffer.from(String(b || ''));
  return aa.length === bb.length && crypto.timingSafeEqual(aa, bb);
}
function makeKey() {
  const part = () => crypto.randomBytes(4).toString('hex').toUpperCase();
  return `WEST-${part()}-${part()}-${part()}`;
}
const server = http.createServer(async (req, res) => {
  try {
    if (req.method === 'GET' && req.url === '/health') {
      return send(res, 200, { ok: true, service: 'WEST License API' });
    }
    if (req.method !== 'POST') return send(res, 405, { message: 'Method not allowed' });
    const body = await readBody(req);

    if (req.url === '/v1/validate') {
      const key = String(body.license || '').trim().toUpperCase();
      const db = readDb();
      const item = db.licenses.find(x => x.key === key);
      if (!item || item.status !== 'active') {
        return send(res, 403, { valid: false, message: 'License tidak ditemukan atau dinonaktifkan' });
      }
      if (item.expiresAt && Date.now() > Date.parse(item.expiresAt)) {
        item.status = 'expired';
        writeDb(db);
        return send(res, 403, { valid: false, message: 'License sudah expired' });
      }
      item.lastValidatedAt = new Date().toISOString();
      writeDb(db);
      return send(res, 200, {
        valid: true, status: 'ACTIVE', expiresAt: item.expiresAt || null
      });
    }

    if (!safeEqual(req.headers['x-admin-key'], ADMIN_KEY)) {
      return send(res, 401, { message: 'Unauthorized' });
    }

    if (req.url === '/v1/licenses/add') {
      const days = Number(body.days);
      if (!Number.isInteger(days) || days < 1 || days > 3650) {
        return send(res, 400, { message: 'days harus 1 sampai 3650' });
      }
      const db = readDb();
      const key = makeKey();
      const expiresAt = new Date(Date.now() + days * 86400000).toISOString();
      db.licenses.push({
        key, status: 'active', createdAt: new Date().toISOString(),
        expiresAt, lastValidatedAt: null
      });
      writeDb(db);
      return send(res, 201, { ok: true, key, status: 'active', expiresAt });
    }

    if (req.url === '/v1/licenses/list') {
      const db = readDb();
      return send(res, 200, { licenses: db.licenses.map(x => ({
        key: x.key, status: x.status, createdAt: x.createdAt, expiresAt: x.expiresAt
      })) });
    }

    if (req.url === '/v1/licenses/revoke') {
      const key = String(body.license || '').trim().toUpperCase();
      const db = readDb();
      const item = db.licenses.find(x => x.key === key);
      if (!item) return send(res, 404, { message: 'License tidak ditemukan' });
      item.status = 'revoked';
      writeDb(db);
      return send(res, 200, { ok: true, message: 'License revoked' });
    }

    return send(res, 404, { message: 'Not found' });
  } catch (error) {
    return send(res, 400, { message: error.message || 'Bad request' });
  }
});
server.listen(PORT, '0.0.0.0', () => console.log(`WEST License API listening on ${PORT}`));
