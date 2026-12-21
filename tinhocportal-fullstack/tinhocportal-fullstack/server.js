const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'store.json');
const SESSION_SECRET = process.env.SESSION_SECRET || 'tinhocportal-dev-secret-change-me';

fs.mkdirSync(DATA_DIR, { recursive: true });

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, stored) {
  const [salt, key] = String(stored || '').split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(key, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function signToken(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token) {
  if (!token || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
    return null;
  }
  try {
    const data = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (data.exp && Date.now() > data.exp) return null;
    return data;
  } catch {
    return null;
  }
}

function defaultStore() {
  const now = new Date().toISOString();
  return {
    users: [
      {
        id: 'u-admin',
        name: 'Quản trị viên Hệ thống',
        email: 'admin@tinhocportal.edu.vn',
        role: 'admin',
        passwordHash: hashPassword('Admin@123'),
        createdAt: now
      },
      {
        id: 'u-teacher',
        name: 'Giảng viên CSE122',
        email: 'teacher@tinhocportal.edu.vn',
        role: 'teacher',
        passwordHash: hashPassword('Teacher@123'),
        createdAt: now
      }
    ],
    loginLogs: []
  };
}

function readStore() {
  if (!fs.existsSync(DB_FILE)) {
    const init = defaultStore();
    fs.writeFileSync(DB_FILE, JSON.stringify(init, null, 2), 'utf8');
    return init;
  }
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
}

function writeStore(store) {
  fs.writeFileSync(DB_FILE, JSON.stringify(store, null, 2), 'utf8');
}

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function getAuthUser(req) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  const payload = verifyToken(token);
  if (!payload) return null;
  const store = readStore();
  return store.users.find(u => u.id === payload.userId) || null;
}

app.post('/api/auth/register', (req, res) => {
  const name = String(req.body?.name || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const role = ['student', 'teacher'].includes(req.body?.role) ? req.body.role : 'student';

  if (name.length < 2 || !email.includes('@') || password.length < 6) {
    return res.status(400).json({ error: 'Vui lòng nhập họ tên, email hợp lệ và mật khẩu tối thiểu 6 ký tự.' });
  }

  const store = readStore();
  if (store.users.some(u => u.email === email)) {
    return res.status(409).json({ error: 'Email này đã có tài khoản. Vui lòng đăng nhập.' });
  }

  const user = {
    id: 'u-' + crypto.randomUUID().slice(0, 8),
    name,
    email,
    role,
    passwordHash: hashPassword(password),
    createdAt: new Date().toISOString()
  };
  store.users.push(user);
  writeStore(store);

  const token = signToken({ userId: user.id, role: user.role, exp: Date.now() + 7 * 86400e3 });
  return res.status(201).json({
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role, createdAt: user.createdAt }
  });
});

app.post('/api/auth/login', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const ua = req.headers['user-agent'] || 'unknown';
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';

  const store = readStore();
  const user = store.users.find(u => u.email === email);
  const ok = Boolean(user && verifyPassword(password, user.passwordHash));

  store.loginLogs.unshift({
    id: 'log-' + crypto.randomUUID().slice(0, 8),
    userId: user ? user.id : null,
    email,
    name: user ? user.name : 'Không tồn tại',
    role: user ? user.role : 'guest',
    status: ok ? 'success' : 'failed',
    ip: String(ip),
    userAgent: String(ua).slice(0, 120),
    loggedAt: new Date().toISOString()
  });
  store.loginLogs = store.loginLogs.slice(0, 500);
  writeStore(store);

  if (!ok) {
    return res.status(401).json({ error: 'Email hoặc mật khẩu không đúng.' });
  }

  const token = signToken({ userId: user.id, role: user.role, exp: Date.now() + 7 * 86400e3 });
  return res.json({
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role, createdAt: user.createdAt }
  });
});

app.get('/api/auth/me', (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Chưa đăng nhập hoặc phiên đã hết hạn.' });
  return res.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role, createdAt: user.createdAt } });
});

app.get('/api/login-logs', (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Cần đăng nhập để xem lịch sử đăng nhập.' });
  const store = readStore();
  const logs = (user.role === 'admin' || user.role === 'teacher')
    ? store.loginLogs
    : store.loginLogs.filter(l => l.userId === user.id || l.email === user.email);
  return res.json({ logs: logs.slice(0, 100) });
});

app.get('/api/users', (req, res) => {
  const user = getAuthUser(req);
  if (!user) return res.status(401).json({ error: 'Cần đăng nhập.' });
  const store = readStore();
  const safeUsers = store.users.map(u => ({ id: u.id, name: u.name, email: u.email, role: u.role, createdAt: u.createdAt }));
  return res.json({ users: safeUsers });
});

app.listen(PORT, () => {
  console.log(`TinHocPortal server running at http://localhost:${PORT}`);
});
