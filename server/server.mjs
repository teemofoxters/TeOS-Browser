import { createServer } from 'node:http';
import { randomBytes, randomInt, scrypt as scryptCallback, timingSafeEqual, createHmac, randomUUID } from 'node:crypto';
import { promisify } from 'node:util';
import pg from 'pg';
import nodemailer from 'nodemailer';

const scrypt = promisify(scryptCallback);
const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL, ssl: process.env.PGSSL === 'true' ? { rejectUnauthorized: true } : undefined, max: 10 });
const port = Number(process.env.PORT || 3000);
const authSecret = process.env.AUTH_SECRET || '';
const otpSecret = process.env.OTP_SECRET || '';
const secureEnv = process.env.NODE_ENV === 'production';
const smtpConfigured = !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASSWORD && process.env.SMTP_FROM);
const mailer = smtpConfigured ? nodemailer.createTransport({ host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT || 587), secure: process.env.SMTP_SECURE === 'true', auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } }) : null;
const limits = new Map();
const allowedPrefs = new Set(['engine','theme','dark','home','restore','tileTargets','tileAppearance','themeBackgrounds','tileOrder','tileSizes','folders','hiddenTiles','customTiles','blockAds']);
const passwordScrypt = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

if (authSecret.length < 48 || otpSecret.length < 32) throw new Error('AUTH_SECRET and OTP_SECRET must be strong random secrets.');
if (secureEnv && !process.env.PUBLIC_ORIGIN?.startsWith('https://')) throw new Error('PUBLIC_ORIGIN must use HTTPS in production.');

await pool.query(`
  CREATE TABLE IF NOT EXISTS accounts (
    id uuid PRIMARY KEY,
    nickname varchar(24) NOT NULL UNIQUE,
    email varchar(254) UNIQUE,
    password_salt text NOT NULL,
    password_hash text NOT NULL,
    password_cost integer NOT NULL DEFAULT 16384,
    email_2fa boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now()
  );
  CREATE TABLE IF NOT EXISTS auth_challenges (
    id uuid PRIMARY KEY,
    account_id uuid NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
    code_hash text NOT NULL,
    expires_at timestamptz NOT NULL,
    attempts smallint NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now()
  );
  CREATE TABLE IF NOT EXISTS account_sync (
    account_id uuid PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE,
    payload jsonb NOT NULL DEFAULT '{}'::jsonb,
    updated_at timestamptz NOT NULL DEFAULT now()
  );
  ALTER TABLE accounts ADD COLUMN IF NOT EXISTS password_cost integer NOT NULL DEFAULT 16384;
`);

function json(res, status, body) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' });
  res.end(JSON.stringify(body));
}
function cleanUser(row) { return { id: row.id, nickname: row.nickname, email: row.email, email2fa: row.email_2fa }; }
function rateLimit(req) {
  const key = req.socket.remoteAddress || 'unknown', now = Date.now(), item = limits.get(key) || { start: now, count: 0 };
  if (now - item.start > 60_000) { item.start = now; item.count = 0; }
  item.count++; limits.set(key, item);
  return item.count <= 90;
}
async function readBody(req, limit = 12_000_000) {
  const chunks = []; let size = 0;
  for await (const chunk of req) { size += chunk.length; if (size > limit) throw Object.assign(new Error('Request body too large.'), { status: 413 }); chunks.push(chunk); }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { throw Object.assign(new Error('Invalid JSON.'), { status: 400 }); }
}
function normalizedNickname(value) { return String(value || '').trim().normalize('NFKC'); }
function validPassword(password) {
  const length = [...password].length;
  if (length < 12 || length > 128) return false;
  const normalized = password.normalize('NFKC').toLowerCase();
  return !/^(.)\1{11,}$/u.test(normalized) && !['password123456','qwerty123456','123456789012','iloveyou1234','admin1234567'].includes(normalized);
}
function validEmail(value) { return typeof value === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 254; }
function otpDigest(challengeId, code) { return createHmac('sha256', otpSecret).update(`${challengeId}:${code}`).digest('hex'); }
async function createChallenge(account) {
  if (!mailer || !account.email) throw Object.assign(new Error('Email 2FA needs SMTP settings and an email address.'), { status: 503 });
  const challengeId = randomUUID(), code = String(randomInt(0, 1_000_000)).padStart(6, '0');
  await pool.query('INSERT INTO auth_challenges(id,account_id,code_hash,expires_at) VALUES($1,$2,$3,now()+interval \'10 minutes\')', [challengeId, account.id, otpDigest(challengeId, code)]);
  try {
    await mailer.sendMail({ from: process.env.SMTP_FROM, to: account.email, subject: 'Код входа в TeOS Browser', text: `Код подтверждения: ${code}\nОн действует 10 минут. Если вы не запрашивали вход, проигнорируйте это письмо.` });
  } catch (error) {
    await pool.query('DELETE FROM auth_challenges WHERE id=$1', [challengeId]);
    throw Object.assign(new Error('Не удалось отправить код на email.'), { status: 502, cause: error });
  }
  return challengeId;
}
function makeToken(account) {
  const now = Math.floor(Date.now() / 1000), header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const payload = Buffer.from(JSON.stringify({ sub: account.id, nickname: account.nickname, email: account.email, iat: now, exp: now + 60 * 60 * 24 * 30 })).toString('base64url');
  const body = `${header}.${payload}`, signature = createHmac('sha256', authSecret).update(body).digest('base64url');
  return `${body}.${signature}`;
}
async function authenticated(req) {
  const token = req.headers.authorization?.match(/^Bearer ([\w.-]+)$/)?.[1];
  if (!token) return null;
  const [header, payload, signature] = token.split('.');
  if (!header || !payload || !signature) return null;
  const expected = createHmac('sha256', authSecret).update(`${header}.${payload}`).digest();
  let supplied; try { supplied = Buffer.from(signature, 'base64url'); } catch { return null; }
  if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) return null;
  let claims; try { claims = JSON.parse(Buffer.from(payload, 'base64url').toString()); } catch { return null; }
  if (claims.exp < Math.floor(Date.now() / 1000)) return null;
  const result = await pool.query('SELECT id,nickname,email,email_2fa FROM accounts WHERE id=$1', [claims.sub]);
  return result.rows[0] || null;
}
function sanitizeSync(body) {
  const preferences = {};
  if (body?.preferences && typeof body.preferences === 'object' && !Array.isArray(body.preferences)) {
    for (const key of allowedPrefs) if (key in body.preferences) preferences[key] = body.preferences[key];
  }
  const bookmarks = Array.isArray(body?.bookmarks) ? body.bookmarks.filter(item => item && typeof item.url === 'string' && /^https?:\/\//i.test(item.url)).slice(0, 5000).map(item => ({ title: String(item.title || '').slice(0, 300), url: item.url.slice(0, 4096) })) : [];
  return { preferences, bookmarks };
}

const server = createServer(async (req, res) => {
  if (!rateLimit(req)) return json(res, 429, { error: 'Слишком много запросов. Подождите минуту.' });
  const path = new URL(req.url || '/', 'http://localhost').pathname;
  try {
    if (req.method === 'GET' && path === '/health') return json(res, 200, { status: 'ok', service: 'TeOS Browser accounts' });
    if (req.method === 'POST' && path === '/v1/auth/register') {
      const body = await readBody(req), nickname = normalizedNickname(body.nickname), password = String(body.password || ''), email = String(body.email || '').trim().toLowerCase() || null, email2fa = body.email2fa === true;
      if (!/^[\p{L}\p{N}_.-]{3,24}$/u.test(nickname)) return json(res, 400, { error: 'Ник: от 3 до 24 букв, цифр, точек, тире или подчёркиваний.' });
      if (!validPassword(password)) return json(res, 400, { error: 'Задайте уникальный пароль длиной от 12 до 128 символов.' });
      if (email && !validEmail(email)) return json(res, 400, { error: 'Укажите корректный email.' });
      if (email2fa && (!email || !mailer)) return json(res, 503, { error: 'Для email 2FA задайте SMTP в настройках сервера и укажите email.' });
      const id = randomUUID(), salt = randomBytes(16).toString('hex'), hash = (await scrypt(password, salt, 64, passwordScrypt)).toString('hex');
      let result;
      try { result = await pool.query('INSERT INTO accounts(id,nickname,email,password_salt,password_hash,password_cost,email_2fa) VALUES($1,$2,$3,$4,$5,$6,$7) RETURNING id,nickname,email,email_2fa', [id,nickname,email,salt,hash,passwordScrypt.N,email2fa]); }
      catch (error) { if (error.code === '23505') return json(res, 409, { error: 'Этот ник или email уже зарегистрирован.' }); throw error; }
      const account = result.rows[0];
      if (email2fa) {
        try { const challengeId = await createChallenge(account); return json(res, 202, { challengeId, email: account.email, message: 'Введите код, отправленный на email.' }); }
        catch (error) { await pool.query('DELETE FROM accounts WHERE id=$1', [id]); throw error; }
      }
      return json(res, 201, { token: makeToken(account), user: cleanUser(account) });
    }
    if (req.method === 'POST' && path === '/v1/auth/login') {
      const body = await readBody(req), nickname = normalizedNickname(body.nickname), password = String(body.password || '');
      const result = await pool.query('SELECT id,nickname,email,email_2fa,password_salt,password_hash,password_cost FROM accounts WHERE nickname=$1', [nickname]);
      const account = result.rows[0];
      if (!account) return json(res, 401, { error: 'Неверный ник или пароль.' });
      const cost = Number(account.password_cost) || 16384;
      const hash = await scrypt(password, account.password_salt, 64, { N: cost, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }), expected = Buffer.from(account.password_hash, 'hex');
      if (hash.length !== expected.length || !timingSafeEqual(hash, expected)) return json(res, 401, { error: 'Неверный ник или пароль.' });
      if (account.email_2fa) {
        try { const challengeId = await createChallenge(account); return json(res, 202, { challengeId, email: account.email, message: 'Код входа отправлен на email.' }); }
        catch (error) { throw error; }
      }
      return json(res, 200, { token: makeToken(account), user: cleanUser(account) });
    }
    if (req.method === 'POST' && path === '/v1/auth/verify-email') {
      const body = await readBody(req), challengeId = String(body.challengeId || ''), code = String(body.code || '');
      if (!/^\d{6}$/.test(code)) return json(res, 400, { error: 'Введите 6-значный код.' });
      const result = await pool.query('SELECT c.id,c.code_hash,c.expires_at,c.attempts,a.id AS account_id,a.nickname,a.email,a.email_2fa FROM auth_challenges c JOIN accounts a ON a.id=c.account_id WHERE c.id=$1', [challengeId]);
      const challenge = result.rows[0];
      if (!challenge || challenge.expires_at < new Date() || challenge.attempts >= 5) { if (challenge) await pool.query('DELETE FROM auth_challenges WHERE id=$1', [challengeId]); return json(res, 401, { error: 'Код истёк или попытки закончились. Запросите код заново.' }); }
      const actual = Buffer.from(otpDigest(challengeId, code)), expected = Buffer.from(challenge.code_hash);
      if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) { await pool.query('UPDATE auth_challenges SET attempts=attempts+1 WHERE id=$1', [challengeId]); return json(res, 401, { error: 'Неверный код.' }); }
      await pool.query('DELETE FROM auth_challenges WHERE id=$1', [challengeId]);
      const account = { id: challenge.account_id, nickname: challenge.nickname, email: challenge.email, email_2fa: challenge.email_2fa };
      return json(res, 200, { token: makeToken(account), user: cleanUser(account) });
    }
    if (path === '/v1/sync' && (req.method === 'GET' || req.method === 'PUT')) {
      const account = await authenticated(req);
      if (!account) return json(res, 401, { error: 'Нужно войти в аккаунт заново.' });
      if (req.method === 'GET') {
        const result = await pool.query('SELECT payload,updated_at FROM account_sync WHERE account_id=$1', [account.id]);
        return json(res, 200, { data: result.rows[0]?.payload || { preferences: {}, bookmarks: [] }, updatedAt: result.rows[0]?.updated_at || null });
      }
      const body = sanitizeSync(await readBody(req));
      await pool.query('INSERT INTO account_sync(account_id,payload) VALUES($1,$2::jsonb) ON CONFLICT(account_id) DO UPDATE SET payload=EXCLUDED.payload,updated_at=now()', [account.id, JSON.stringify(body)]);
      return json(res, 200, { ok: true, updatedAt: new Date().toISOString() });
    }
    return json(res, 404, { error: 'Маршрут не найден.' });
  } catch (error) {
    const status = error.status || 500;
    if (status === 500) console.error('request failed:', error.message);
    return json(res, status, { error: status === 500 ? 'Внутренняя ошибка сервера.' : error.message });
  }
});

server.listen(port, '0.0.0.0', () => console.log(`TeOS Browser account service listening on :${port}`));
process.on('SIGTERM', async () => { server.close(); await pool.end(); process.exit(0); });
process.on('SIGINT', async () => { server.close(); await pool.end(); process.exit(0); });
