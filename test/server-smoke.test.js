const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn, spawnSync } = require('node:child_process');
const net = require('node:net');
const path = require('node:path');

async function reservePort() {
  const server = net.createServer();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const { port } = server.address();
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  return port;
}

test('backend starts safely and responds to its health check without services configured', async t => {
  const port = await reservePort();
  const logs = [];
  let spawnError;
  const server = spawn(process.execPath, ['Admin Panel/server.js'], {
    cwd: path.join(__dirname, '..'),
    env: {
      ...process.env,
      NODE_ENV: 'test',
      PORT: String(port),
      SESSION_SECRET: 'ci-only-random-session-secret',
      DEFAULT_ADMIN_PASSWORD: '',
      DEFAULT_ADMIN_EMAIL: '',
      EMAIL_USER: '',
      EMAIL_PASS: '',
      MONGODB_URI: 'mongodb://127.0.0.1:1/portfolio?serverSelectionTimeoutMS=250&connectTimeoutMS=250'
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  server.on('error', error => { spawnError = error; });
  server.stdout.on('data', chunk => logs.push(chunk.toString()));
  server.stderr.on('data', chunk => logs.push(chunk.toString()));
  t.after(() => {
    if (!server.killed) server.kill();
  });

  let response;
  let lastError;
  const deadline = Date.now() + 20000;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) break;
    try {
      response = await fetch(`http://127.0.0.1:${port}/api/health`, {
        signal: AbortSignal.timeout(500)
      });
      break;
    } catch (error) {
      lastError = error;
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }

  assert.ok(response, `Backend did not start (exit ${server.exitCode}): ${spawnError || lastError}\n${logs.join('')}`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: 'Backend running successfully!' });
});

test('production startup refuses to run without required secrets', () => {
  const result = spawnSync(process.execPath, ['Admin Panel/server.js'], {
    cwd: path.join(__dirname, '..'),
    env: {
      ...process.env,
      NODE_ENV: 'production',
      PORT: '0',
      MONGODB_URI: '',
      SESSION_SECRET: '',
      DEFAULT_ADMIN_PASSWORD: '',
      DEFAULT_ADMIN_EMAIL: '',
      EMAIL_USER: '',
      EMAIL_PASS: ''
    },
    encoding: 'utf8',
    timeout: 10000
  });

  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Missing required production environment variables/);
  assert.doesNotMatch(result.stdout, /Server running/);
});
