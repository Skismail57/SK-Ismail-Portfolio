const test = require('node:test');
const assert = require('node:assert/strict');
const {
  isAutomatedUserAgent,
  isHumanDocumentRequest,
  isSameOriginBrowserAction,
  recordHumanDocumentVisit,
  visitorKeyOf
} = require('../utils/visitorTracking');

function makeRequest(overrides = {}) {
  const headers = {
    'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0',
    accept: 'text/html',
    'sec-fetch-dest': 'document',
    'sec-fetch-mode': 'navigate',
    host: 'portfolio.example',
    origin: 'https://portfolio.example'
  };
  return {
    method: 'GET',
    path: '/',
    ip: '203.0.113.10',
    socket: { remoteAddress: '203.0.113.10' },
    get: name => headers[name.toLowerCase()] || '',
    ...overrides,
    headers
  };
}

test('counts only human portfolio document navigations', () => {
  assert.equal(isHumanDocumentRequest(makeRequest()), true);
  assert.equal(isHumanDocumentRequest(makeRequest({ path: '/api/health' })), false);
  assert.equal(isHumanDocumentRequest(makeRequest({ path: '/style.css' })), false);
  assert.equal(isHumanDocumentRequest(makeRequest({ method: 'POST' })), false);
  assert.equal(isHumanDocumentRequest(makeRequest({ ip: '127.0.0.1' })), false);
});

test('identifies automated user agents', () => {
  assert.equal(isAutomatedUserAgent('Googlebot/2.1'), true);
  assert.equal(isAutomatedUserAgent('Mozilla/5.0 Chrome/120.0'), false);
  assert.equal(isAutomatedUserAgent(''), true);
});

test('accepts only same-origin browser actions', () => {
  assert.equal(isSameOriginBrowserAction(makeRequest()), true);
  const foreign = makeRequest();
  foreign.headers.origin = 'https://attacker.example';
  assert.equal(isSameOriginBrowserAction(foreign), false);
});

test('creates stable, non-reversible visitor identifiers', () => {
  const request = makeRequest();
  const key = visitorKeyOf(request, 'test-secret');
  assert.equal(key, visitorKeyOf(request, 'test-secret'));
  assert.notEqual(key, visitorKeyOf(makeRequest({ ip: '203.0.113.11' }), 'test-secret'));
  assert.equal(key.includes(request.ip), false);
});

test('records a unique visit and treats duplicate visits as already recorded', async () => {
  const request = makeRequest();
  const visits = [];
  const Visitor = {
    async create(visit) {
      if (visits.length) {
        const error = new Error('duplicate');
        error.code = 11000;
        throw error;
      }
      visits.push(visit);
    }
  };
  const geoip = { lookup: () => ({ country: 'US', city: 'Example' }) };

  assert.equal(await recordHumanDocumentVisit(request, Visitor, geoip, 'test-secret'), true);
  assert.equal(await recordHumanDocumentVisit(request, Visitor, geoip, 'test-secret'), false);
  assert.equal(visits.length, 1);
  assert.equal(visits[0].path, '/');
  assert.equal(visits[0].location.country, 'US');
});
