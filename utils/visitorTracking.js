const crypto = require('crypto');

const VISIT_WINDOW_MS = 30 * 60 * 1000;
const AUTOMATION_OR_BOT = /\b(bot|crawler|spider|slurp|preview|headless|phantomjs|selenium|playwright|puppeteer|lighthouse|pagespeed|curl|wget|python-requests|httpx|go-http-client|node-fetch|okhttp|powershell|ahrefs|semrush|facebookexternalhit|twitterbot|linkedinbot|slackbot|discordbot|telegrambot|whatsapp|googlebot|bingbot|duckduckbot|baiduspider|yandexbot|gptbot|claudebot|perplexitybot|bytespider)\b/i;
const STATIC_FILE = /\.(?:avif|bmp|css|eot|gif|ico|jpe?g|js|json|map|mp3|mp4|pdf|png|svg|ttf|webm|webp|woff2?)$/i;

function userAgentOf(req) {
  return String(req.get('user-agent') || '').trim();
}

function clientIpOf(req) {
  return String(req.ip || req.socket?.remoteAddress || req.connection?.remoteAddress || '')
    .replace(/^::ffff:/i, '');
}

function isLoopback(ip) {
  return ip === '::1' || ip === '127.0.0.1' || ip.startsWith('127.');
}

function isAutomatedUserAgent(userAgent) {
  return !userAgent || AUTOMATION_OR_BOT.test(userAgent);
}

function isHumanDocumentRequest(req) {
  if (req.method !== 'GET') return false;
  if (req.path.startsWith('/api/') || req.path.startsWith('/admin')) return false;
  if (/^\/(?:admin(?:-[^/]+)?|forgot-password(?:-success)?|otp-verification|set-new-password)\.html$/i.test(req.path)) return false;
  if (req.path === '/robots.txt' || req.path === '/sitemap.xml' || STATIC_FILE.test(req.path)) return false;

  const accept = String(req.get('accept') || '');
  if (!/\btext\/html\b/i.test(accept)) return false;

  const destination = req.get('sec-fetch-dest');
  if (destination && destination.toLowerCase() !== 'document') return false;
  const mode = req.get('sec-fetch-mode');
  if (mode && mode.toLowerCase() !== 'navigate') return false;

  const userAgent = userAgentOf(req);
  if (isAutomatedUserAgent(userAgent) || isLoopback(clientIpOf(req))) return false;
  return true;
}

function visitorKeyOf(req, secret) {
  const ip = clientIpOf(req);
  const userAgent = userAgentOf(req);
  if (!ip || !userAgent || isLoopback(ip)) return '';
  return crypto.createHmac('sha256', secret || 'portfolio-analytics-fingerprint')
    .update(`${ip}|${userAgent.toLowerCase()}`)
    .digest('hex');
}

async function recordHumanDocumentVisit(req, Visitor, geoip, secret) {
  if (!isHumanDocumentRequest(req)) return false;

  const ip = clientIpOf(req);
  const userAgent = userAgentOf(req);
  const visitorKey = visitorKeyOf(req, secret);
  if (!visitorKey) return false;

  const now = new Date();
  const visitWindow = Math.floor(now.getTime() / VISIT_WINDOW_MS);
  const geo = geoip.lookup(ip);
  try {
    await Visitor.create({
      ip,
      visitorKey,
      visitWindow,
      userAgent,
      location: geo ? { country: geo.country, city: geo.city } : null,
      path: req.path || '/',
      timestamp: now
    });
    return true;
  } catch (error) {
    if (error && error.code === 11000) return false;
    throw error;
  }
}

function isSameOriginBrowserAction(req) {
  const userAgent = userAgentOf(req);
  const ip = clientIpOf(req);
  if (!userAgent || isAutomatedUserAgent(userAgent) || !ip || isLoopback(ip)) return false;

  const source = req.get('origin') || req.get('referer');
  const host = String(req.get('host') || '').toLowerCase();
  if (!source || !host) return false;
  try {
    return new URL(source).host.toLowerCase() === host;
  } catch (error) {
    return false;
  }
}

module.exports = {
  VISIT_WINDOW_MS,
  isAutomatedUserAgent,
  isHumanDocumentRequest,
  isSameOriginBrowserAction,
  recordHumanDocumentVisit,
  visitorKeyOf
};
