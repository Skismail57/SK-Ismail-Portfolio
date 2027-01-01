const express = require('express');
const compression = require('compression');
const cors = require('cors');
const bodyParser = require('body-parser');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const rateLimit = require('express-rate-limit');
const session = require('express-session');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
require('dotenv').config();

const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const productionRequirements = [
  'MONGODB_URI',
  'SESSION_SECRET',
  'DEFAULT_ADMIN_PASSWORD',
  'DEFAULT_ADMIN_EMAIL',
  'RESEND_API_KEY'
];
if (IS_PRODUCTION) {
  const missing = productionRequirements.filter(name => !process.env[name]);
  if (missing.length) {
    throw new Error(`Missing required production environment variables: ${missing.join(', ')}`);
  }
  if (process.env.SESSION_SECRET.length < 32) {
    throw new Error('SESSION_SECRET must contain at least 32 characters in production');
  }
  if (process.env.DEFAULT_ADMIN_PASSWORD.length < 12) {
    throw new Error('DEFAULT_ADMIN_PASSWORD must contain at least 12 characters in production');
  }
}

// Import models
const User = require('./models/User');
const Contact = require('./models/Contact');
const Email = require('./models/Email');
const Project = require('./models/Project');
const { Visitor, ProjectView, ProjectViewVisit, ResumeDownload, Skill, Certificate, PerformanceMetric } = require('./models/Analytics');

// Import utilities
const backupManager = require('./utils/backup');
const migrationManager = require('./utils/migration');
const queryOptimizer = require('./utils/queryOptimizer');
const {
  VISIT_WINDOW_MS,
  isSameOriginBrowserAction,
  recordHumanDocumentVisit,
  visitorKeyOf
} = require('./utils/visitorTracking');

const app = express();
const PORT = process.env.PORT || 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
let geoip;
function lookupGeoip(ip) {
  if (!geoip) geoip = require('geoip-lite');
  return geoip.lookup(ip);
}
if (!process.env.SESSION_SECRET && !IS_PRODUCTION) {
  console.warn('SESSION_SECRET is unset; sessions will be invalidated when the server restarts.');
}
// Render (and most PaaS) terminate TLS at one reverse proxy and forward plain
// HTTP with an X-Forwarded-Proto header. Express must trust that hop, otherwise
// req.secure stays false and express-session silently drops the `secure: true`
// session cookie — so admin sign-in bounces straight back to the login page.
// TRUST_PROXY (a numeric hop count) overrides the production default of 1.
const trustProxyHops = Number(process.env.TRUST_PROXY || (IS_PRODUCTION ? 1 : 0));
if (trustProxyHops > 0) app.set('trust proxy', trustProxyHops);

// MongoDB connection
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/portfolio';
mongoose.connect(MONGODB_URI)
.then(() => {
  console.log('✅ Connected to MongoDB');
  
  // Initialize database utilities
  console.log('✅ Database utilities initialized');
})
.catch(err => {
  console.error('MongoDB connection error:', err);
  if (IS_PRODUCTION) process.exit(1);
  console.log('Starting without MongoDB - using in-memory storage');
});

// Rate limiting - only for API routes
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // limit each IP to 1000 API requests per windowMs
  message: 'Too many API requests, please try again later.',
  skip: (req) => {
    // Skip rate limiting for non-API routes
    return !req.path.startsWith('/api/');
  }
});

// File upload configuration
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadPath = path.join(__dirname, '_images');
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter: function (req, file, cb) {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

// Middleware
// Compress text responses (HTML, CSS, JS, JSON, SVG) before they leave the
// server. Already-compressed media such as webm/webp/png is skipped
// automatically, so this only shrinks payloads that actually benefit.
app.use(compression());
app.use(apiLimiter);
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Visitor tracking middleware.
// Counts ONLY a real human opening the portfolio page (a document request for
// the site's HTML entry). Static assets, API calls, admin pages, bots, crawlers,
// link previews and prefetches are never recorded, so there are no false visits.
// Runs before the static mounts so it sees the homepage request first.
const BOT_RE = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|facebookcatalog|whatsapp|telegram|discord|embedly|quora|pinterest|vkshare|w3c_validator|validator|monitor|uptime|pingdom|statuscake|headless|phantom|puppeteer|playwright|lighthouse|gtmetrix|pagespeed|ahrefs|semrush|mj12|dotbot|petalbot|bytespider|yandex|baidu|sogou|exabot|ia_archiver|archive\.org|semrushbot|python-requests|curl|wget|go-http-client|axios|node-fetch|okhttp|java\/|libwww|httpclient|postman|insomnia/i;
app.use(async (req, res, next) => {
  // Only real page loads count: GET requests for the portfolio HTML entry.
  if (req.method !== 'GET') return next();
  const p = req.path;
  if (p !== '/' && p !== '/index.html') return next();

  const ua = req.get('User-Agent') || '';
  if (!ua || BOT_RE.test(ua)) return next();

  // Ignore browser prefetch / prerender requests (not a human reading the page).
  const purpose = req.get('Sec-Purpose') || req.get('Purpose') || '';
  if (/prefetch|prerender/i.test(purpose)) return next();

  try {
    const ip = req.ip || req.connection.remoteAddress;
    const geo = lookupGeoip(ip);
    await new Visitor({
      ip,
      userAgent: ua,
      location: geo ? { country: geo.country, city: geo.city } : null,
      path: p
    }).save();
  } catch (error) {
    console.error('Error saving visitor:', error);
  }
  next();
});

// ---- Static hosting ---------------------------------------------------------
// This server is the single backend: it serves the Next.js static export (the
// `out/` folder produced by `next build`) at "/" and the admin console (this
// folder) at /admin. The repository root also holds non-Next assets that must
// stay reachable, so it keeps its own mount for /unplugged.
const SITE_ROOT = path.join(__dirname, '..');
const SITE_PUBLIC = path.join(SITE_ROOT, 'out');
// Never expose server-side files, source or backups through the static mounts.
app.use((req, res, next) => {
  const p = decodeURIComponent(req.path || '');
  if (/^\/(Admin Panel|backups|node_modules|models|utils|data|migrations)(\/|$)/i.test(p) ||
      /^\/(server\.js|package\.json|package-lock\.json|\.env)/i.test(p)) {
    return res.status(404).end();
  }
  next();
});
// ---- Browser caching for static assets -------------------------------------
// Content-hashed / version-tagged assets (css, js, fonts, images, media) are
// safe to keep in the browser for a year, so repeat visits skip the network
// entirely. HTML and JSON always revalidate so content updates appear at once.
const IMMUTABLE_RE = /\.(?:css|js|mjs|woff2?|ttf|otf|eot|png|jpe?g|webp|avif|gif|svg|ico|mp4|webm|mp3|wasm)$/i;
function setStaticCache(res, filePath) {
  if (IMMUTABLE_RE.test(filePath)) {
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  } else {
    res.setHeader('Cache-Control', 'no-cache');
  }
}

// Portfolio site: the Next.js static export — index.html for "/", plus its
// css/js/images/videos (_next/, images/, icons/, videos/, …).
app.get('/', (req, res) => res.sendFile(path.join(SITE_PUBLIC, 'index.html')));
app.use(express.static(SITE_PUBLIC, { index: false, setHeaders: setStaticCache }));
// Offline / 404 "unplugged" page: lives at the repository root (outside out/,
// so it survives every rebuild) and is also what sw.js falls back to offline.
app.use('/unplugged', express.static(path.join(SITE_ROOT, 'unplugged'), { setHeaders: setStaticCache }));
// Admin console files that live in this folder (self-contained dashboard, uploads).
app.use(express.static(__dirname, { setHeaders: setStaticCache }));
// Admin self-hosted fonts (kept under /admin-assets so they never collide with
// the portfolio's own /fonts folder).
app.use('/admin-assets/fonts', express.static(path.join(__dirname, 'fonts'), { setHeaders: setStaticCache }));

// Session configuration
app.use(session({
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: IS_PRODUCTION,
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Authentication + roles (2-step admin sign-in lives in admin-auth.js)
const adminAuth = require('./admin-auth')({
  User, inMemoryUsers: () => inMemoryUsers,   // getter: inMemoryUsers is declared further down
  generateOTP, sendEmailOTP, sendSMSOTP, rateLimit
});
const requireAuth = adminAuth.requireAuth;     // any signed-in user; roles are enforced by the guards below

// viewers are read-only, editors can change content, only admins reach system tools
app.use(['/api/skills', '/api/certificates', '/api/upload', '/api/contacts',
         '/api/projects', '/api/gallery', '/api/site-settings'], adminAuth.writeGuard);
app.use(['/api/admin', '/api/backups', '/api/migrations', '/api/query', '/api/emails'],
        adminAuth.requireRole('admin'));
app.use(['/api/auth/login', '/api/auth/verify-2fa', '/api/auth/resend-2fa',
         '/api/auth/forgot-password', '/api/auth/reset-password'], adminAuth.limiter);
app.use('/admin', (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

// Email configuration — sent over Resend's HTTPS API (port 443).
// Render's free tier blocks outbound SMTP (25/465/587), so plain Gmail SMTP
// would hang and never deliver. HTTPS is not blocked.
const EMAIL_FROM = process.env.EMAIL_FROM || 'Portfolio Admin <onboarding@resend.dev>';

async function sendEmail({ to, subject, html, text, replyTo }) {
  if (!process.env.RESEND_API_KEY) throw new Error('RESEND_API_KEY is not configured');
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ from: EMAIL_FROM, to: [to], subject, html, text,
                           ...(replyTo && { reply_to: replyTo }) }),
    signal: AbortSignal.timeout(15000)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || `Resend API error (${response.status})`);
  return data;
}

// Escape user-supplied values before they are interpolated into the
// notification email's HTML, so a visitor cannot inject markup or links.
const esc = s => String(s ?? '').replace(/[&<>"']/g,
  c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// Contact form endpoint
app.post('/api/contact', async (req, res) => {
  try {
    const { username, email, phone, message } = req.body || {};
    
    // Validate required fields (server-side: never trust the browser)
    if (typeof username !== 'string' || typeof email !== 'string' || typeof message !== 'string' ||
        !username.trim() || !email.trim() || !message.trim()) {
      return res.status(400).json({ 
        success: false, 
        message: 'Please fill in all required fields' 
      });
    }
    // Length + format checks so oversized or malformed input is rejected early.
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRe.test(email) || email.length > 254) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address' });
    }
    if (username.length > 100) {
      return res.status(400).json({ success: false, message: 'Name is too long' });
    }
    if (phone && String(phone).length > 30) {
      return res.status(400).json({ success: false, message: 'Phone number is too long' });
    }
    if (message.length > 5000) {
      return res.status(400).json({ success: false, message: 'Message is too long' });
    }
    
    // Store contact in database
    const ip = req.ip || req.connection.remoteAddress;
    const geo = lookupGeoip(ip);
    
    const contact = new Contact({
      name: username,
      email: email,
      phone: phone,
      message: message,
      ip,
      location: geo ? { country: geo.country, city: geo.city } : null,
      userAgent: req.get('User-Agent')
    });
    
    await contact.save();
    console.log('✅ New contact message saved:', contact._id);

    // Reply to the visitor immediately — never make them wait on SMTP.
    // The notification email is sent in the background; if it fails, the
    // message is still stored and the visitor still sees success.
    res.json({ success: true, message: 'Message sent successfully' });

    sendEmail({
      // Resend's free onboarding@resend.dev sender only delivers to the account's
      // own address, so the default must stay skportfolio57@gmail.com unless a
      // domain is verified and EMAIL_TO is set to something else.
      to: process.env.EMAIL_TO || 'skportfolio57@gmail.com',
      replyTo: email,
      subject: `Portfolio Contact: ${username.replace(/[\r\n]/g, ' ')}`,
      html: `
    <h3>New Contact Form Submission</h3>
    <p><strong>Name:</strong> ${esc(username)}</p>
    <p><strong>Email:</strong> ${esc(email)}</p>
    <p><strong>Phone:</strong> ${esc(phone)}</p>
    <p><strong>Message:</strong></p>
    <p>${esc(message).replace(/\n/g, '<br>')}</p>`
    })
      .then(() => console.log('✅ Contact notification email sent'))
      .catch(emailError => console.log('⚠️ Email sending failed (message still saved):', emailError.message));
  } catch (error) {
    console.error('Contact form error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to send message. Please try again.' 
    });
  }
});

// Real Analytics Dashboard with MongoDB
app.get('/api/analytics', async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const totalVisits = await Visitor.countDocuments();
    const todayVisits = await Visitor.countDocuments({ timestamp: { $gte: today } });
    const totalContacts = await Contact.countDocuments();
    const recentVisitors = await Visitor.find().sort({ timestamp: -1 }).limit(10);
    const projectViews = await ProjectView.find();
    
    // Get top countries
    const topCountries = await Visitor.aggregate([
      { $match: { 'location.country': { $exists: true, $ne: null } } },
      { $group: { _id: '$location.country', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
      { $project: { country: '$_id', count: 1, _id: 0 } }
    ]);
    
    res.json({
      totalVisits,
      todayVisits,
      totalContacts,
      projectViews: projectViews.reduce((acc, pv) => {
        acc[pv.projectId] = pv.views;
        return acc;
      }, {}),
      recentVisitors,
      topCountries
    });
  } catch (error) {
    console.error('Analytics error:', error);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
});

// Project view tracking with MongoDB
app.post('/api/project-view/:projectId', async (req, res) => {
  try {
    const { projectId } = req.params;
    
    let projectView = await ProjectView.findOne({ projectId });
    if (!projectView) {
      projectView = new ProjectView({ projectId, views: 1 });
    } else {
      projectView.views++;
      projectView.lastViewed = new Date();
    }
    
    await projectView.save();
    console.log(`Project ${projectId} viewed. Total views: ${projectView.views}`);
    res.json({ success: true, views: projectView.views });
  } catch (error) {
    console.error('Project view tracking error:', error);
    res.status(500).json({ error: 'Failed to track project view' });
  }
});

// Skills management API with MongoDB
app.get('/api/skills', async (req, res) => {
  try {
    const skills = await Skill.find().sort({ order: 1, createdAt: 1 });
    res.json(skills);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch skills' });
  }
});

app.post('/api/skills', requireAuth, async (req, res) => {
  try {
    const { name, description, icon } = req.body;
    const newSkill = new Skill({ name, description, icon });
    await newSkill.save();
    res.json(newSkill);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create skill' });
  }
});

app.delete('/api/skills/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    await Skill.findByIdAndDelete(id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete skill' });
  }
});

// Certificate management API with MongoDB
app.get('/api/certificates', async (req, res) => {
  try {
    const certificates = await Certificate.find().sort({ order: 1, createdAt: 1 });
    res.json(certificates);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch certificates' });
  }
});

app.post('/api/certificates', requireAuth, async (req, res) => {
  try {
    const { filename, description } = req.body;
    const newCertificate = new Certificate({ filename, description });
    await newCertificate.save();
    res.json({ success: true, certificate: newCertificate });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create certificate' });
  }
});

app.delete('/api/certificates/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    await Certificate.findByIdAndDelete(id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete certificate' });
  }
});

// Search functionality with MongoDB
app.get('/api/search', async (req, res) => {
  try {
    const { q } = req.query;
    if (!q) return res.json({ skills: [], certificates: [] });
    
    const searchRegex = new RegExp(q, 'i');
    
    const matchingSkills = await Skill.find({
      $or: [
        { name: searchRegex },
        { description: searchRegex }
      ]
    });
    
    const matchingCertificates = await Certificate.find({
      $or: [
        { filename: searchRegex },
        { description: searchRegex }
      ]
    });
    
    res.json({ skills: matchingSkills, certificates: matchingCertificates });
  } catch (error) {
    res.status(500).json({ error: 'Search failed' });
  }
});

// Sign-in: password -> emailed code -> session (see admin-auth.js)
app.post('/api/auth/login',      adminAuth.login);
app.get ('/api/auth/2fa-status', adminAuth.status);
app.post('/api/auth/verify-2fa', adminAuth.verify);
app.post('/api/auth/resend-2fa', adminAuth.resend);

app.post('/api/auth/logout', (req, res) => {
  req.session.destroy((error) => {
    if (error) return res.status(500).json({ error: 'Could not sign out.' });
    res.clearCookie('connect.sid');
    res.json({ success: true });
  });
});

app.get('/api/auth/me', (req, res) => {
  if (req.session.user) {
    res.json({ user: req.session.user });
  } else {
    res.status(401).json({ error: 'Not authenticated' });
  }
});

// Change password route
app.post('/api/auth/change-password', requireAuth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.session.user.id;
    
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current and new passwords are required' });
    }
    
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters' });
    }
    
    try {
      // Try MongoDB first. Query by username (session stores it) — not by _id,
      // because the stored _id may be a string and findById casts to ObjectId.
      const user = await User.findOne({ username: req.session.user.username });
      if (user && (await user.comparePassword(currentPassword))) {
        const bcrypt = require('bcryptjs');
        const hashed = await bcrypt.hash(newPassword, 12);
        await User.findOneAndUpdate({ username: user.username }, { password: hashed });
        return res.json({ success: true, message: 'Password updated successfully' });
      }
    } catch (dbError) {
      console.log('MongoDB password change failed, trying in-memory');
    }
    
    // Fallback to in-memory
    const bcrypt = require('bcryptjs');
    const userIndex = inMemoryUsers.findIndex(u => u._id === userId);
    if (userIndex !== -1) {
      const user = inMemoryUsers[userIndex];
      if (await bcrypt.compare(currentPassword, user.password)) {
        user.password = await bcrypt.hash(newPassword, 12);
        return res.json({ success: true, message: 'Password updated successfully' });
      }
    }
    
    res.status(401).json({ error: 'Current password is incorrect' });
  } catch (error) {
    console.error('Password change error:', error);
    res.status(500).json({ error: 'Password change failed' });
  }
});

// Change username route
app.post('/api/auth/change-username', requireAuth, async (req, res) => {
  try {
    const { newUsername, password } = req.body;
    const userId = req.session.user.id;
    
    if (!newUsername || !password) {
      return res.status(400).json({ error: 'New username and password are required' });
    }
    
    if (newUsername.length < 3) {
      return res.status(400).json({ error: 'Username must be at least 3 characters' });
    }
    
    try {
      // Check if username already exists in MongoDB (exclude the current user).
      const existingUser = await User.findOne({ username: newUsername });
      if (existingUser && String(existingUser._id) !== String(userId)) {
        return res.status(400).json({ error: 'Username already exists' });
      }
      
      // Try MongoDB first. Query by username — not by _id (stored _id may be a
      // string; findById casts to ObjectId and matches nothing).
      const user = await User.findOne({ username: req.session.user.username });
      if (user && (await user.comparePassword(password))) {
        await User.findOneAndUpdate({ username: user.username }, { username: newUsername });
        req.session.user.username = newUsername;
        return res.json({ success: true, message: 'Username updated successfully' });
      }
    } catch (dbError) {
      console.log('MongoDB username change failed, trying in-memory');
    }
    
    // Fallback to in-memory
    const bcrypt = require('bcryptjs');
    
    // Check if username exists in memory
    const existingInMemory = inMemoryUsers.find(u => u.username === newUsername && u._id !== userId);
    if (existingInMemory) {
      return res.status(400).json({ error: 'Username already exists' });
    }
    
    const userIndex = inMemoryUsers.findIndex(u => u._id === userId);
    if (userIndex !== -1) {
      const user = inMemoryUsers[userIndex];
      if (await bcrypt.compare(password, user.password)) {
        user.username = newUsername;
        req.session.user.username = newUsername;
        return res.json({ success: true, message: 'Username updated successfully' });
      }
    }
    
    res.status(401).json({ error: 'Password is incorrect' });
  } catch (error) {
    console.error('Username change error:', error);
    res.status(500).json({ error: 'Username change failed' });
  }
});

// File upload routes
app.post('/api/upload/certificate', requireAuth, upload.single('certificate'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    
    const certificate = new Certificate({
      filename: req.file.filename,
      originalName: req.file.originalname,
      description: req.body.description || ''
    });
    
    await certificate.save();
    res.json({ success: true, certificate });
  } catch (error) {
    res.status(500).json({ error: 'Upload failed' });
  }
});

app.post('/api/upload/project-image', requireAuth, upload.single('image'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    
    res.json({ 
      success: true, 
      filename: req.file.filename,
      originalName: req.file.originalname,
      path: `/images/${req.file.filename}`
    });
  } catch (error) {
    res.status(500).json({ error: 'Upload failed' });
  }
});

// Get contacts for admin
app.get('/api/contacts', requireAuth, async (req, res) => {
  try {
    const contacts = await Contact.find().sort({ createdAt: -1 });
    res.json(contacts);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch contacts' });
  }
});

// Update contact status
app.patch('/api/contacts/:id', requireAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    
    await Contact.findByIdAndUpdate(id, { status });
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update contact' });
  }
});

// Resume download tracking with MongoDB
app.post('/api/resume-download', async (req, res) => {
  try {
    const download = new ResumeDownload({
      ip: req.ip || req.connection.remoteAddress
    });
    
    await download.save();
    console.log('Resume downloaded:', download._id);
    res.json({ success: true });
  } catch (error) {
    console.error('Resume download tracking error:', error);
    res.status(500).json({ error: 'Failed to track download' });
  }
});

// In-memory fallback storage
let inMemoryUsers = [];
let inMemoryContacts = [];
let inMemoryVisitors = [];
let inMemoryProjectViews = {};
let inMemorySkills = [
  { _id: '1', name: 'AI Development', description: 'Python, Pandas, NumPy, Excel, Kaggle, Hugging Face, scikit-learn, Google Colab, Blackbox AI, ChatGPT', icon: 'fas fa-paint-brush' },
  { _id: '2', name: 'Data Science', description: 'Python, Pandas, NumPy, Excel, WEKA, Tableau, GPT Excel, Blackbox AI, ChatGPT, Gemini', icon: 'fas fa-chart-line' },
  { _id: '3', name: 'Web Development', description: 'HTML, CSS, JavaScript, PHP, MySQL, Python, AngularJS, MS Access, Blackbox AI', icon: 'fas fa-code' }
];
let inMemoryCertificates = [];

// Create default admin user
async function createDefaultAdmin() {
  const adminPassword = process.env.DEFAULT_ADMIN_PASSWORD;
  const adminEmail = process.env.DEFAULT_ADMIN_EMAIL;
  try {
    // Try MongoDB first
    const adminExists = await User.findOne({ role: 'admin' });
    if (adminExists) return;
    if (!adminPassword || !adminEmail) {
      console.warn('Admin account was not provisioned; set DEFAULT_ADMIN_EMAIL and DEFAULT_ADMIN_PASSWORD.');
      return;
    }
    const defaultAdmin = new User({
      username: 'admin',
      email: adminEmail,
      phone: '+918904851665',
      password: adminPassword,
      role: 'admin'
    });
    await defaultAdmin.save();
    console.log('Default admin user created in MongoDB (username: admin)');
  } catch (error) {
    if (!adminPassword || !adminEmail) {
      console.warn('Admin account was not provisioned; set DEFAULT_ADMIN_EMAIL and DEFAULT_ADMIN_PASSWORD.');
      return;
    }
    if (IS_PRODUCTION) {
      console.error('Admin account provisioning failed in production.');
      return;
    }
    console.log('MongoDB not available, using in-memory admin');
    // Fallback to in-memory
    const bcrypt = require('bcryptjs');
    const hashedPassword = await bcrypt.hash(adminPassword, 12);
    inMemoryUsers.push({
      _id: 'admin1',
      username: 'admin',
      email: adminEmail,
      phone: '+918904851665',
      password: hashedPassword,
      role: 'admin'
    });
    console.log('In-memory admin user created (username: admin)');
  }
}

// Admin pages
const AP = f => path.join(__dirname, f);
// The admin pages live in this folder itself (no admin-pages/ subfolder).
// Only the two shared login assets are exposed under /admin-assets.
app.get('/admin-assets/style.css', (req, res) => res.sendFile(path.join(__dirname, 'style.css')));
app.get('/admin-assets/script.js', (req, res) => res.sendFile(path.join(__dirname, 'script.js')));
app.get('/admin-assets/fonts.css', (req, res) => {
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.sendFile(path.join(__dirname, 'admin-fonts.css'));
});
app.get('/admin/login',                (req, res) => req.session.user ? res.redirect('/admin') : res.sendFile(AP('admin-login.html')));
app.get('/admin/forgot-password',      (req, res) => res.sendFile(AP('forgot-password.html')));
app.get('/admin/forgot-password/sent', (req, res) => res.sendFile(AP('forgot-password-success.html')));
app.get('/admin/verify-otp',           (req, res) => res.sendFile(AP('otp-verification.html')));
app.get('/admin/set-new-password',     (req, res) => res.sendFile(AP('set-new-password.html')));
app.get('/admin/2fa',                  adminAuth.twoFaPage(AP('admin-2fa.html')));
app.get('/admin',                      adminAuth.dashboardPage(AP('admin-dashboard.html')));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'Backend running successfully!' });
});

// Real-user monitoring: the page beacons Core Web Vitals-style timings here.
// Values are clamped to sane numbers so a hostile client cannot poison the data.
app.post('/api/rum', async (req, res) => {
  res.status(204).end(); // never make the browser wait on telemetry
  try {
    const b = req.body || {};
    const num = (v, max) => {
      const n = Number(v);
      return Number.isFinite(n) && n >= 0 && n <= max ? Math.round(n) : undefined;
    };
    const metric = new PerformanceMetric({
      path: String(b.path || '/').slice(0, 200),
      device: ['mobile', 'tablet', 'desktop'].includes(b.device) ? b.device : 'desktop',
      connection: b.connection ? String(b.connection).slice(0, 24) : undefined,
      ttfb: num(b.ttfb, 60000),
      fcp: num(b.fcp, 60000),
      lcp: num(b.lcp, 120000),
      cls: Number.isFinite(Number(b.cls)) && Number(b.cls) >= 0 && Number(b.cls) <= 10 ? Number(b.cls) : undefined,
      loadTime: num(b.loadTime, 120000),
      userAgent: (req.get('User-Agent') || '').slice(0, 300)
    });
    await metric.save();
  } catch (err) {
    // Telemetry must never break the site; MongoDB may simply be unavailable.
  }
});

// Real-time analytics endpoint
app.get('/api/realtime', async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const visitors = await Visitor.countDocuments({ timestamp: { $gte: today } });
    const pageViews = visitors;

    const activity = await Visitor.find({ timestamp: { $gte: today } })
      .sort({ timestamp: -1 })
      .limit(10);

    // Compute average session time from real visitor timestamps (seconds) — no mock data.
    let avgSessionTime = 0;
    const times = activity.map(v => new Date(v.timestamp).getTime()).sort((a, b) => a - b);
    if (times.length >= 2) {
      const span = times[times.length - 1] - times[0];
      avgSessionTime = Math.round(span / 1000 / times.length);
    }

    res.json({
      liveVisitors: visitors,
      pageViews,
      avgSessionTime,
      activity: activity.map(v => ({
        type: 'page_view',
        page: v.path || '/',
        timestamp: v.timestamp
      }))
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Admin user management endpoints
app.get('/api/admin/users', requireAuth, async (req, res) => {
  try {
    if (req.session.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    const users = await User.find({}).select('-password');
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/admin/users', requireAuth, async (req, res) => {
  try {
    if (req.session.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    const user = await User.create(req.body);
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.patch('/api/admin/users/:id', requireAuth, async (req, res) => {
  try {
    if (req.session.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    const user = await User.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/admin/users/:id', requireAuth, async (req, res) => {
  try {
    if (req.session.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    await User.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// CMS endpoints
app.get('/api/admin/cms/history', requireAuth, async (req, res) => {
  try {
    if (req.session.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    res.json({ history: [] }); // Placeholder for CMS history
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/admin/cms/update', requireAuth, async (req, res) => {
  try {
    if (req.session.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/admin/cms/revert/:id', requireAuth, async (req, res) => {
  try {
    if (req.session.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Backup endpoints
app.get('/api/backups', requireAuth, async (req, res) => {
  try {
    if (req.session.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    const backups = backupManager.listBackups();
    res.json(backups);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/backups/create', requireAuth, async (req, res) => {
  try {
    if (req.session.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    const result = await backupManager.createBackup();
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/backups/:name', requireAuth, async (req, res) => {
  try {
    if (req.session.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    const result = backupManager.deleteBackup(req.params.name);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/backups/restore/:name', requireAuth, async (req, res) => {
  try {
    if (req.session.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    const result = await backupManager.restoreBackup(req.params.name);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Migration endpoints
app.get('/api/migrations/status', requireAuth, async (req, res) => {
  try {
    if (req.session.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    const status = await migrationManager.getMigrationStatus();
    res.json(status);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/migrations/migrate', requireAuth, async (req, res) => {
  try {
    if (req.session.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    const results = await migrationManager.migrate();
    res.json(results);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/migrations/rollback', requireAuth, async (req, res) => {
  try {
    if (req.session.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    const results = await migrationManager.rollback();
    res.json(results);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Query optimization endpoints
app.get('/api/query/stats', requireAuth, async (req, res) => {
  try {
    if (req.session.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    const stats = await queryOptimizer.getQueryStats();
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/query/slow', requireAuth, async (req, res) => {
  try {
    if (req.session.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    const queries = await queryOptimizer.getSlowQueries();
    res.json(queries);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/query/indexes/:collection', requireAuth, async (req, res) => {
  try {
    if (req.session.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    const analysis = await queryOptimizer.analyzeIndexes(req.params.collection);
    res.json(analysis);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Email management endpoints
app.get('/api/emails', requireAuth, async (req, res) => {
  try {
    if (req.session.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    const emails = await Email.find().sort({ createdAt: -1 });
    res.json(emails);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/emails/send', requireAuth, async (req, res) => {
  try {
    if (req.session.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    const { to, subject, body } = req.body;
    
    const email = await Email.create({
      to,
      subject,
      body,
      status: 'pending'
    });
    
    // Try to send email
    try {
      await sendEmail({ to, subject, text: body });

      email.status = 'sent';
      email.sentAt = new Date();
      await email.save();
    } catch (error) {
      email.status = 'failed';
      email.error = error.message;
      await email.save();
    }
    
    res.json(email);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/emails/retry/:id', requireAuth, async (req, res) => {
  try {
    if (req.session.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    const email = await Email.findById(req.params.id);
    
    if (!email) {
      return res.status(404).json({ error: 'Email not found' });
    }
    
    email.retries += 1;
    email.status = 'pending';
    await email.save();
    
    // Retry sending
    try {
      await sendEmail({ to: email.to, subject: email.subject, text: email.body });

      email.status = 'sent';
      email.sentAt = new Date();
      await email.save();
    } catch (error) {
      email.status = 'failed';
      email.error = error.message;
      await email.save();
    }
    
    res.json(email);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/emails/:id', requireAuth, async (req, res) => {
  try {
    if (req.session.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    await Email.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/emails/stats', requireAuth, async (req, res) => {
  try {
    if (req.session.user.role !== 'admin') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    const stats = await Email.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// OTP generation function
function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// Send OTP via Email
async function sendEmailOTP(email, otp, username) {
  try {
    if (!process.env.RESEND_API_KEY) {
      if (!IS_PRODUCTION) console.warn('Email service is not configured; 2FA code was not sent.');
      return false;
    }

    await sendEmail({
      to: email,
      subject: 'Portfolio Admin Verification Code',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #0a66c2;">Portfolio Admin Verification</h2>
          <p>Hello <strong>${username}</strong>,</p>
          <p>Use the verification code below to continue:</p>
          <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; text-align: center; margin: 20px 0;">
            <h1 style="color: #0a66c2; font-size: 32px; margin: 0;">${otp}</h1>
          </div>
          <p><strong>This OTP will expire in 10 minutes.</strong></p>
          <p>If you didn't request this, please ignore this email.</p>
          <hr>
          <p style="color: #666; font-size: 12px;">Portfolio Admin System</p>
        </div>
      `
    });
    console.log(`✅ Email OTP sent successfully to ${email}`);
    return true;
  } catch (error) {
    console.error('❌ Email sending failed:', error.message);
    return false;
  }
}

// Send OTP via SMS (placeholder - requires SMS service like Twilio)
async function sendSMSOTP(phone, otp, username) {
  if (!IS_PRODUCTION) console.warn('SMS delivery is not configured; no verification code was sent.');
  return false;
}

// Forgot password - initiate reset
app.post('/api/auth/forgot-password', async (req, res) => {
  try {
    const { identifier, method } = req.body; // identifier can be username, email, or phone
    
    if (!identifier || !method) {
      return res.status(400).json({ error: 'Identifier and method are required' });
    }
    
    let user = null;
    
    try {
      // Try MongoDB first
      user = await User.findOne({
        $or: [
          { username: identifier },
          { email: identifier },
          { phone: identifier }
        ]
      });
    } catch (dbError) {
      console.log('MongoDB search failed, trying in-memory');
      // Fallback to in-memory
      user = inMemoryUsers.find(u => 
        u.username === identifier || 
        u.email === identifier || 
        u.phone === identifier
      );
    }
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    
    const otp = generateOTP();
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    
    try {
      // Try MongoDB first. Use username (not _id) because the admin document's
      // _id may be stored as a string; findByIdAndUpdate would cast it to an
      // ObjectId and silently match nothing, leaving the OTP unsaved.
      if (user._id) {
        await User.findOneAndUpdate(
          { username: user.username },
          { resetOTP: otp, resetOTPExpiry: otpExpiry, resetMethod: method }
        );
      }
    } catch (dbError) {
      // Update in-memory user
      const userIndex = inMemoryUsers.findIndex(u => u._id === user._id);
      if (userIndex !== -1) {
        inMemoryUsers[userIndex].resetOTP = otp;
        inMemoryUsers[userIndex].resetOTPExpiry = otpExpiry;
        inMemoryUsers[userIndex].resetMethod = method;
      }
    }
    
    // Send OTP based on method
    try {
      if (method === 'email') {
        await sendEmailOTP(user.email, otp, user.username);
      } else if (method === 'phone') {
        await sendSMSOTP(user.phone, otp, user.username);
      }
      
      res.json({ 
        success: true, 
        message: `OTP sent to your ${method}`,
        method: method,
        maskedContact: method === 'email' 
          ? user.email.replace(/(.{2})(.*)(@.*)/, '$1***$3')
          : user.phone.replace(/(\+\d{2})(\d{4})(\d{4})/, '$1****$3')
      });
    } catch (error) {
      console.error('OTP sending failed:', error);
      // Still return success since OTP is shown in console
      res.json({ 
        success: true, 
        message: `OTP displayed in server console (${method} service not configured)`,
        method: method,
        maskedContact: method === 'email' 
          ? user.email.replace(/(.{2})(.*)(@.*)/, '$1***$3')
          : user.phone.replace(/(\+\d{2})(\d{4})(\d{4})/, '$1****$3')
      });
    }
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ error: 'Password reset failed' });
  }
});

// Verify OTP and reset password
app.post('/api/auth/reset-password', async (req, res) => {
  try {
    const { identifier, otp, newPassword } = req.body;
    
    if (!identifier || !otp || !newPassword) {
      return res.status(400).json({ error: 'All fields are required' });
    }
    
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }
    
    let user = null;
    
    try {
      // Find the user with a matching, non-expired OTP. Query by identifier
      // (username/email/phone) — never by _id, because the stored _id may be a
      // string and Mongoose would cast it to ObjectId, matching nothing.
      user = await User.findOne({
        $or: [
          { username: identifier },
          { email: identifier },
          { phone: identifier }
        ],
        resetOTP: otp,
        resetOTPExpiry: { $gt: new Date() }
      });
      
      if (user) {
        // Update in one atomic query (avoids save() re-querying by string _id).
        const bcrypt = require('bcryptjs');
        const hashed = await bcrypt.hash(newPassword, 12);
        await User.findOneAndUpdate(
          { username: user.username },
          {
            password: hashed,
            resetOTP: null,
            resetOTPExpiry: null,
            resetMethod: null
          }
        );
        return res.json({ success: true, message: 'Password reset successfully' });
      }
    } catch (dbError) {
      console.log('MongoDB reset failed, trying in-memory');
    }
    
    // Fallback to in-memory
    const bcrypt = require('bcryptjs');
    const userIndex = inMemoryUsers.findIndex(u => 
      (u.username === identifier || u.email === identifier || u.phone === identifier) &&
      u.resetOTP === otp &&
      u.resetOTPExpiry && new Date(u.resetOTPExpiry) > new Date()
    );
    
    if (userIndex !== -1) {
      inMemoryUsers[userIndex].password = await bcrypt.hash(newPassword, 12);
      inMemoryUsers[userIndex].resetOTP = null;
      inMemoryUsers[userIndex].resetOTPExpiry = null;
      inMemoryUsers[userIndex].resetMethod = null;
      return res.json({ success: true, message: 'Password reset successfully' });
    }
    
    res.status(400).json({ error: 'Invalid or expired OTP' });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ error: 'Password reset failed' });
  }
});

// ===== Projects / Gallery / Profile & background images / traffic chart =====
// ============================================================
//  PASTE INTO server.js (after your existing multer `upload`, `requireAuth`
//  and mongoose setup). Adds the routes the new admin dashboard uses for
//  Projects, Gallery, Profile/Background images and the traffic chart.
//  Uploaded files go to /_images (same folder as your certificates).
// ============================================================
const fsx = require('fs'), pathx = require('path');

const GalleryItem = mongoose.model('GalleryItem', new mongoose.Schema({
  title: String, filename: { type: String, required: true }
}, { timestamps: true }));

const SiteSettings = mongoose.model('SiteSettings', new mongoose.Schema({
  key: { type: String, default: 'main', unique: true }, profileImage: String, bgImage: String
}, { timestamps: true }));

// admin + editor may change content; viewers are read-only
const canEdit = (req, res, next) =>
  ['admin', 'editor'].includes(req.session?.user?.role) ? next()
    : res.status(403).json({ error: 'Editor access required' });

const removeFile = f => { if (f && !/^(https?:|data:)/.test(f)) fsx.unlink(pathx.join(__dirname, '_images', pathx.basename(f)), () => {}); };

// ---- Projects ----
const PROJECT_FIELDS = ['slug', 'title', 'cls', 'repo', 'live', 'category', 'desc', 'order'];
const parseTools = v => Array.isArray(v) ? v : (typeof v === 'string' && v.trim() ? v.split(',').map(s => s.trim()).filter(Boolean) : []);
const parseHighlights = v => Array.isArray(v) ? v : (typeof v === 'string' && v.trim() ? v.split('\n').map(s => s.trim()).filter(Boolean) : []);
app.get('/api/projects', async (req, res) => {
  try { res.json(await Project.find().sort({ order: 1, createdAt: -1 })); }
  catch (e) { res.status(500).json({ error: e.message }); }
});
app.post('/api/projects', requireAuth, canEdit, upload.single('image'), async (req, res) => {
  try {
    const body = {};
    PROJECT_FIELDS.forEach(k => { if (req.body[k] !== undefined) body[k] = req.body[k]; });
    if (!body.title) return res.status(400).json({ error: 'Title is required' });
    body.tools = parseTools(req.body.tools);
    body.highlights = parseHighlights(req.body.highlights);
    if (req.file) body.image = req.file.filename;
    res.json({ success: true, project: await Project.create(body) });
  } catch (e) { res.status(500).json({ error: e.message }); }
});
app.put('/api/projects/:id', requireAuth, canEdit, upload.single('image'), async (req, res) => {
  try {
    const p = await Project.findById(req.params.id); if (!p) return res.status(404).json({ error: 'Not found' });
    PROJECT_FIELDS.forEach(k => { if (req.body[k] !== undefined) p[k] = req.body[k]; });
    if (req.body.tools !== undefined) p.tools = parseTools(req.body.tools);
    if (req.body.highlights !== undefined) p.highlights = parseHighlights(req.body.highlights);
    if (req.file) { removeFile(p.image); p.image = req.file.filename; }
    await p.save(); res.json({ success: true, project: p });
  } catch (e) { res.status(500).json({ error: e.message }); }
});
app.delete('/api/projects/:id', requireAuth, canEdit, async (req, res) => {
  const p = await Project.findByIdAndDelete(req.params.id); if (p) removeFile(p.image); res.json({ success: true });
});

// ---- Gallery ----
app.get('/api/gallery', async (req, res) => res.json(await GalleryItem.find().sort({ createdAt: -1 })));
app.post('/api/gallery', requireAuth, canEdit, upload.single('image'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  res.json({ success: true, item: await GalleryItem.create({ title: req.body.title, filename: req.file.filename }) });
});
app.delete('/api/gallery/:id', requireAuth, canEdit, async (req, res) => {
  const g = await GalleryItem.findByIdAndDelete(req.params.id); if (g) removeFile(g.filename); res.json({ success: true });
});

// ---- Profile & background image ----
const getSite = async () => (await SiteSettings.findOne({ key: 'main' })) || SiteSettings.create({ key: 'main' });
app.get('/api/site-settings', async (req, res) => res.json(await getSite()));
for (const [route, field] of [['profile-image', 'profileImage'], ['bg-image', 'bgImage']]) {
  app.post(`/api/site-settings/${route}`, requireAuth, canEdit, upload.single('image'), async (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    const s = await getSite(); removeFile(s[field]); s[field] = req.file.filename; await s.save(); res.json({ success: true, settings: s });
  });
  app.delete(`/api/site-settings/${route}`, requireAuth, canEdit, async (req, res) => {
    const s = await getSite(); removeFile(s[field]); s[field] = ''; await s.save(); res.json({ success: true, settings: s });
  });
}

// ---- Traffic chart (works whatever your Visitor date field is called) ----
app.get('/api/analytics/timeseries', requireAuth, async (req, res) => {
  const days = Math.min(90, Math.max(1, +req.query.days || 14));
  const since = new Date(Date.now() - days * 864e5);
  const rows = await Visitor.aggregate([
    { $match: { _id: { $gte: mongoose.Types.ObjectId.createFromTime(Math.floor(since / 1000)) } } },
    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: { $toDate: '$_id' } } }, count: { $sum: 1 } } },
    { $sort: { _id: 1 } }
  ]);
  const map = Object.fromEntries(rows.map(r => [r._id, r.count]));
  res.json(Array.from({ length: days }, (_, i) => {
    const d = new Date(Date.now() - (days - 1 - i) * 864e5).toISOString().slice(0, 10);
    return { date: d, count: map[d] || 0 };
  }));
});

// ---- Reset analytics (admin only): wipe visitor + project-view + download data ----
app.post('/api/admin/analytics/reset', requireAuth, adminAuth.requireRole('admin'), async (req, res) => {
  try {
    const visitorResult = await Visitor.deleteMany({});
    const projectViewResult = await ProjectView.deleteMany({});
    const resumeResult = await ResumeDownload.deleteMany({});
    res.json({
      success: true,
      deleted: {
        visitors: visitorResult.deletedCount,
        projectViews: projectViewResult.deletedCount,
        resumeDownloads: resumeResult.deletedCount
      }
    });
  } catch (error) {
    console.error('Analytics reset error:', error);
    res.status(500).json({ error: 'Failed to reset analytics data' });
  }
});

// ---- Optional: let your public site read these ----
// Public pages can call GET /api/projects, /api/gallery, /api/site-settings
// and use  "/_images/" + filename  as the image URL.

// ---- 404 handler (AFTER every route and express.static, right before app.listen) ----
// API calls get JSON; a browser navigation for a missing page gets the "unplugged"
// page (served from the portfolio root, one folder up). The wording stays the same
// as the standalone snippet; only the file location follows this single-server layout.
app.use((req, res) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'Not found' });
  if (req.method === 'GET' && (req.accepts(['html', 'json']) === 'html')) {
    return res.status(404).sendFile(path.join(SITE_ROOT, 'unplugged', 'index.html'));
  }
  res.status(404).type('text').send('Not found');
});

app.listen(PORT, async () => {
  console.log(`Server running on http://localhost:${PORT}`);
  await createDefaultAdmin();
});
