import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:3000';

async function request(method, path, body = null, token = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {})
      }
    };
    if (body) options.headers['Content-Length'] = Buffer.byteLength(JSON.stringify(body));

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(data) });
        } catch {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

let authToken = null;
let createdUserId = null;
let createdTaskId = null;

test('GET /health should return ok', async (t) => {
  const res = await request('GET', '/health');
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.status, 'ok');
  assert.strictEqual(res.body.service, 'avynt-orchestrator-api');
});

test('POST /api/v1/auth/register should create a user', async (t) => {
  const res = await request('POST', '/api/v1/auth/register', {
    email: `test-${Date.now()}@avynt.ai`,
    name: 'Test User',
    password: 'TestPassword123'
  });
  assert.strictEqual(res.status, 201);
  assert.ok(res.body.user);
  assert.ok(res.body.token);
  assert.strictEqual(res.body.user.role, 'admin'); // First user is admin
  createdUserId = res.body.user.id;
  authToken = res.body.token;
});

test('POST /api/v1/auth/login should authenticate', async (t) => {
  // Register first
  const email = `login-${Date.now()}@avynt.ai`;
  await request('POST', '/api/v1/auth/register', {
    email,
    name: 'Login Test',
    password: 'TestPassword123'
  });

  const res = await request('POST', '/api/v1/auth/login', {
    email,
    password: 'TestPassword123'
  });
  assert.strictEqual(res.status, 200);
  assert.ok(res.body.token);
  assert.strictEqual(res.body.user.email, email);
});

test('POST /api/v1/auth/logout should invalidate token', async (t) => {
  const email = `logout-${Date.now()}@avynt.ai`;
  await request('POST', '/api/v1/auth/register', {
    email,
    name: 'Logout Test',
    password: 'TestPassword123'
  });

  // Login to get token
  const loginRes = await request('POST', '/api/v1/auth/login', {
    email,
    password: 'TestPassword123'
  });
  const token = loginRes.body.token;

  // Logout
  const logoutRes = await request('POST', '/api/v1/auth/logout', null, token);
  assert.strictEqual(logoutRes.status, 200);
  assert.strictEqual(logoutRes.body.message, 'Logout realizado com sucesso');

  // Token should no longer work
  const meRes = await request('GET', '/api/v1/users', null, token);
  assert.strictEqual(meRes.status, 401);
});

test('GET /api/v1/tasks should require auth', async (t) => {
  const res = await request('GET', '/api/v1/tasks');
  assert.strictEqual(res.status, 401);
});

test('POST /api/v1/tasks should create a task with auth', async (t) => {
  // Register and login
  const email = `task-${Date.now()}@avynt.ai`;
  await request('POST', '/api/v1/auth/register', {
    email,
    name: 'Task Test',
    password: 'TestPassword123'
  });
  const loginRes = await request('POST', '/api/v1/auth/login', {
    email,
    password: 'TestPassword123'
  });
  const token = loginRes.body.token;

  const res = await request('POST', '/api/v1/tasks', {
    title: 'Test Task',
    description: 'Test description'
  }, token);
  assert.strictEqual(res.status, 201);
  assert.ok(res.body.id);
  assert.strictEqual(res.body.title, 'Test Task');
  assert.strictEqual(res.body.status, 'pending');
  createdTaskId = res.body.id;
});

test('GET /api/v1/tasks should list tasks with auth', async (t) => {
  const email = `list-${Date.now()}@avynt.ai`;
  await request('POST', '/api/v1/auth/register', {
    email,
    name: 'List Test',
    password: 'TestPassword123'
  });
  const loginRes = await request('POST', '/api/v1/auth/login', {
    email,
    password: 'TestPassword123'
  });
  const token = loginRes.body.token;

  await request('POST', '/api/v1/tasks', {
    title: 'List Test Task',
    description: 'Description'
  }, token);

  const res = await request('GET', '/api/v1/tasks', null, token);
  assert.strictEqual(res.status, 200);
  assert.ok(Array.isArray(res.body));
  assert.ok(res.body.length >= 1);
});

test('PATCH /api/v1/tasks/:id/status should update status', async (t) => {
  const email = `patch-${Date.now()}@avynt.ai`;
  await request('POST', '/api/v1/auth/register', {
    email,
    name: 'Patch Test',
    password: 'TestPassword123'
  });
  const loginRes = await request('POST', '/api/v1/auth/login', {
    email,
    password: 'TestPassword123'
  });
  const token = loginRes.body.token;

  const createRes = await request('POST', '/api/v1/tasks', {
    title: 'Patch Test Task',
    description: 'Description'
  }, token);
  const taskId = createRes.body.id;

  const res = await request('PATCH', `/api/v1/tasks/${taskId}/status`, {
    status: 'completed'
  }, token);
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.status, 'completed');
});

test('POST /api/v1/tasks/:id/execute should queue a task', async (t) => {
  const email = `exec-${Date.now()}@avynt.ai`;
  await request('POST', '/api/v1/auth/register', {
    email,
    name: 'Exec Test',
    password: 'TestPassword123'
  });
  const loginRes = await request('POST', '/api/v1/auth/login', {
    email,
    password: 'TestPassword123'
  });
  const token = loginRes.body.token;

  const createRes = await request('POST', '/api/v1/tasks', {
    title: 'Exec Test Task',
    description: 'Description'
  }, token);
  const taskId = createRes.body.id;

  const res = await request('POST', `/api/v1/tasks/${taskId}/execute`, {
    agent: 'openhands'
  }, token);
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.status, 'queued');
  assert.strictEqual(res.body.agent, 'openhands');
});

test('GET /api/v1/agents should return available agents', async (t) => {
  const email = `agents-${Date.now()}@avynt.ai`;
  await request('POST', '/api/v1/auth/register', {
    email,
    name: 'Agents Test',
    password: 'TestPassword123'
  });
  const loginRes = await request('POST', '/api/v1/auth/login', {
    email,
    password: 'TestPassword123'
  });
  const token = loginRes.body.token;

  const res = await request('GET', '/api/v1/agents', null, token);
  assert.strictEqual(res.status, 200);
  assert.ok(Array.isArray(res.body));
  assert.ok(res.body.length >= 3);
  const agentIds = res.body.map(a => a.id);
  assert.ok(agentIds.includes('openhands'));
  assert.ok(agentIds.includes('hermes'));
  assert.ok(agentIds.includes('ruflo'));
});

test('POST /api/v1/auth/register should reject missing fields', async (t) => {
  const res = await request('POST', '/api/v1/auth/register', {
    email: 'no-pass@avynt.ai'
  });
  assert.strictEqual(res.status, 400);
});

test('POST /api/v1/auth/login should reject wrong password', async (t) => {
  const email = `wrong-${Date.now()}@avynt.ai`;
  await request('POST', '/api/v1/auth/register', {
    email,
    name: 'Wrong Test',
    password: 'CorrectPassword123'
  });
  const res = await request('POST', '/api/v1/auth/login', {
    email,
    password: 'WrongPassword123'
  });
  assert.strictEqual(res.status, 401);
});
