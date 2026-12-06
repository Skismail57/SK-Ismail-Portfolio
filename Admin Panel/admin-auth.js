/**
 * admin-auth.js  --  2-step admin sign-in + role guards for server.js
 *
 *   password OK  ->  6-digit code (email/SMS)  ->  session opened  ->  /admin
 *
 * The session user is NOT set until the code is verified, so nothing behind
 * requireAuth / requireRole can be reached with the password alone.
 *
 * Usage (see SETUP.md):   const adminAuth = require('./admin-auth')({ User, inMemoryUsers: () => inMemoryUsers, generateOTP, sendEmailOTP, sendSMSOTP, rateLimit });
 */
const crypto = require('crypto');

module.exports = function createAdminAuth({ User, inMemoryUsers, generateOTP, sendEmailOTP, sendSMSOTP, rateLimit, bcrypt }) {
  bcrypt = bcrypt || require('bcryptjs');
  const TWO_FA_ON = String(process.env.ADMIN_2FA || 'on').toLowerCase() !== 'off';
  const exposeDevCode = process.env.ADMIN_2FA_DEV_CODE === 'true' &&
    ['development', 'test'].includes(process.env.NODE_ENV);
  const OTP_TTL = 10 * 60 * 1000, MAX_TRIES = 5, RESEND_GAP = 30 * 1000;
  const ROLES = ['admin', 'editor', 'viewer'];

  const mem = () => (typeof inMemoryUsers === 'function' ? inMemoryUsers() : (inMemoryUsers || []));   // pass a getter: `let inMemoryUsers` is declared later in server.js
  const mask = (u) => u.email ? u.email.replace(/(.{2})(.*)(@.*)/, '$1***$3') : (u.phone || '').replace(/(\+\d{2})(\d{4})(\d{4})/, '$1****$3');
  const hash = (code) => crypto.createHash('sha256').update(String(code)).digest('hex');
  const same = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && crypto.timingSafeEqual(x, y); };

  async function findUser(username) {
    try { const u = await User.findOne({ username }); if (u) return { u, db: true }; } catch (e) { /* fall back */ }
    const m = mem().find(x => x.username === username);
    return m ? { u: m, db: false } : null;
  }
  const passOk = async (f, pw) => f.db ? f.u.comparePassword(pw) : bcrypt.compare(pw, f.u.password);
  const sessionUser = (u) => ({ id: u._id, username: u.username, role: u.role });
  const regenerate = (req) => new Promise((res, rej) => req.session.regenerate(e => e ? rej(e) : res()));

  async function issueCode(req, f) {
    const code = generateOTP();
    req.session.pending2fa = { id: String(f.u._id), username: f.u.username, otpHash: hash(code), exp: Date.now() + OTP_TTL, tries: 0, sentAt: Date.now() };
    const delivered = await sendEmailOTP(f.u.email, code, f.u.username);
    if (delivered) {
      req.session.pending2fa.deliveryStatus = 'sent';
      return true;
    }
    if (exposeDevCode) {
      req.session.pending2fa.deliveryStatus = 'fallback';
      req.session.pending2fa.developmentCode = code;
      return true;
    }
    delete req.session.pending2fa;
    return false;
  }

  const h = {};

  // POST /api/auth/login  { username, password }
  h.login = async (req, res) => {
    try {
      // Server-side validation: only well-formed strings of a sane length are
      // ever passed to the database or bcrypt.
      const body = req.body || {};
      const username = typeof body.username === 'string' ? body.username.trim() : '';
      const password = typeof body.password === 'string' ? body.password : '';
      if (!username || !password)
        return res.status(400).json({ error: 'Username and password are required' });
      if (username.length > 100 || password.length > 200)
        return res.status(400).json({ error: 'Invalid credentials' });

      const f = await findUser(username);

      // Per-account lockout: rate limiting keys on IP, but this also stops a
      // distributed brute-force that rotates source addresses.
      if (f && f.db && typeof f.u.isLocked === 'function' && f.u.isLocked())
        return res.status(429).json({ error: 'Too many failed attempts. Please try again later.' });

      if (!f || !(await passOk(f, password))) {
        // Count the failure (DB users only) so repeated guesses trip the lock.
        if (f && f.db && typeof f.u.incFailedLogin === 'function') { try { await f.u.incFailedLogin(); } catch (e) {} }
        return res.status(401).json({ error: 'Invalid credentials' });
      }
      if (f.db && typeof f.u.resetFailedLogin === 'function') { try { await f.u.resetFailedLogin(); } catch (e) {} }
      if (!ROLES.includes(f.u.role)) return res.status(403).json({ error: 'This account cannot use the admin panel' });

      await regenerate(req);                           // new session id: no fixation
      if (!TWO_FA_ON) {
        req.session.user = sessionUser(f.u);
        return res.json({ success: true, user: { username: f.u.username, role: f.u.role } });
      }
      if (!f.u.email) {
        return res.status(403).json({ error: 'Admin verification email is not configured.' });
      }
      if (!(await issueCode(req, f))) {
        return res.status(503).json({ error: 'We could not email your verification code. Please try again or contact the administrator.' });
      }
      return res.json({ success: true, requires2fa: true });
    } catch (e) { console.error('Login error:', e); res.status(500).json({ error: 'Login failed' }); }
  };

  // GET /api/auth/2fa-status
  h.status = (req, res) => {
    const p = req.session.pending2fa;
    if (!p || p.exp < Date.now()) return res.status(401).json({ error: 'No verification pending' });
    findUser(p.username).then(f => res.json({
      username: p.username,
      maskedContact: f ? mask(f.u) : '',
      deliveryStatus: p.deliveryStatus || 'sent',
      ...(exposeDevCode && p.developmentCode ? { developmentCode: p.developmentCode } : {})
    }));
  };

  // POST /api/auth/verify-2fa  { otp }
  h.verify = async (req, res) => {
    const p = req.session.pending2fa;
    if (!p || p.exp < Date.now()) { delete req.session.pending2fa; return res.status(401).json({ error: 'Your verification expired. Please sign in again.' }); }
    const otp = String((req.body || {}).otp || '');
    if (!/^\d{6}$/.test(otp)) return res.status(400).json({ error: 'Enter the 6-digit code.' });
    if (++p.tries > MAX_TRIES) { delete req.session.pending2fa; return res.status(429).json({ error: 'Too many wrong codes. Please sign in again.' }); }
    if (!same(hash(otp), p.otpHash)) return res.status(401).json({ error: `Incorrect code. ${MAX_TRIES - p.tries} tries left.` });
    const f = await findUser(p.username);
    if (!f) return res.status(401).json({ error: 'Account not found.' });
    try { await regenerate(req); } catch (e) { return res.status(500).json({ error: 'Session error' }); }
    req.session.user = sessionUser(f.u);
    res.json({ success: true, user: { username: f.u.username, role: f.u.role } });
  };

  // POST /api/auth/resend-2fa
  h.resend = async (req, res) => {
    const p = req.session.pending2fa;
    if (!p) return res.status(401).json({ error: 'No verification pending' });
    if (Date.now() - p.sentAt < RESEND_GAP) return res.status(429).json({ error: 'Please wait a moment before requesting another code.' });
    const f = await findUser(p.username);
    if (!f) return res.status(401).json({ error: 'Account not found.' });
    if (!(await issueCode(req, f))) {
      return res.status(503).json({ error: 'We could not email your verification code. Please try again or contact the administrator.' });
    }
    res.json({
      success: true,
      maskedContact: mask(f.u),
      deliveryStatus: req.session.pending2fa.deliveryStatus,
      ...(exposeDevCode && req.session.pending2fa.developmentCode
        ? { developmentCode: req.session.pending2fa.developmentCode }
        : {})
    });
  };

  // ---------- guards ----------
  h.requireAuth = (req, res, next) => req.session.user ? next() : res.status(401).json({ error: 'Authentication required' });
  h.requireRole = (...roles) => (req, res, next) => {
    if (!req.session.user) return res.status(401).json({ error: 'Authentication required' });
    return roles.includes(req.session.user.role) ? next() : res.status(403).json({ error: roles.join(' / ') + ' access required' });
  };
  h.canEdit = h.requireRole('admin', 'editor');
  // read-only for viewers: block every non-GET on the admin-managed collections
  h.writeGuard = (req, res, next) => (req.method === 'GET' || req.method === 'HEAD') ? next() : h.canEdit(req, res, next);

  // ---------- page gates ----------
  h.dashboardPage = (file) => (req, res) => {
    if (req.session.user) return res.sendFile(file);
    return res.redirect(req.session.pending2fa ? '/admin/2fa' : '/admin/login');
  };
  h.twoFaPage = (file) => (req, res) => req.session.pending2fa ? res.sendFile(file) : res.redirect('/admin/login');

  // limiters (20 requests / 15 min per IP, shared across login, 2FA and password-reset endpoints)
  h.limiter = rateLimit ? rateLimit({ windowMs: 15 * 60 * 1000, max: 20, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many attempts. Try again in a few minutes.' } }) : (q, s, n) => n();
  return h;
};
