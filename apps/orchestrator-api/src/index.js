'use strict';

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { Pool } = require('pg');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const fetch = require('node-fetch');

const app = express();
const PORT = process.env.ORCHESTRATOR_PORT || 3000;
const JWT_SECRET = process.env.NEXTAUTH_SECRET || 'dev-secret-change-me';
const DATABASE_URL = process.env.DATABASE_URL;

// ---------------------------------------------------------------------------
// Banco de dados (PostgreSQL)
// ---------------------------------------------------------------------------
let pool;
async function initDb() {
  if (!DATABASE_URL) {
    console.warn('AVISO: DATABASE_URL não configurado. Usando modo memória (apenas desenvolvimento).');
    return;
  }
  pool = new Pool({ connectionString: DATABASE_URL });

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      email VARCHAR(255) UNIQUE NOT NULL,
      name VARCHAR(255),
      password_hash VARCHAR(255) NOT NULL,
      role VARCHAR(50) NOT NULL DEFAULT 'user',
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS sessions (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      token_hash VARCHAR(255) NOT NULL,
      expires_at TIMESTAMP NOT NULL,
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS tasks (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      title VARCHAR(500) NOT NULL,
      description TEXT,
      status VARCHAR(50) NOT NULL DEFAULT 'pending',
      agent VARCHAR(100),
      result TEXT,
      artifact_url TEXT,
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS approvals (
      id SERIAL PRIMARY KEY,
      task_id INTEGER REFERENCES tasks(id) ON DELETE CASCADE,
      action VARCHAR(255) NOT NULL,
      status VARCHAR(50) NOT NULL DEFAULT 'pending',
      approver_id INTEGER REFERENCES users(id),
      decided_at TIMESTAMP,
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS audit_log (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id),
      action VARCHAR(255) NOT NULL,
      resource VARCHAR(255),
      details TEXT,
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);

  console.log('Banco de dados inicializado com sucesso.');
}

// ---------------------------------------------------------------------------
// Middleware
// ---------------------------------------------------------------------------
app.use(helmet());
app.use(cors());
app.use(express.json());

function authMiddleware(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token de autenticação necessário' });
  }
  const token = auth.substring(7);
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Token inválido ou expirado' });
  }
}

function auditLog(userId, action, resource, details) {
  if (!pool) return;
  pool.query(
    'INSERT INTO audit_log (user_id, action, resource, details) VALUES ($1, $2, $3, $4)',
    [userId, action, resource, details]
  ).catch(() => {});
}

// ---------------------------------------------------------------------------
// Healthcheck
// ---------------------------------------------------------------------------
app.get('/health', async (req, res) => {
  let db = 'unknown';
  if (pool) {
    try {
      await pool.query('SELECT 1');
      db = 'ok';
    } catch (e) {
      db = 'error';
    }
  }
  res.json({
    service: 'avynt-orchestrator-api',
    status: 'ok',
    version: '1.0.0',
    database: db,
    timestamp: new Date().toISOString()
  });
});

// ---------------------------------------------------------------------------
// Adaptador: FreeLLMAPI (gateway de modelos)
// ---------------------------------------------------------------------------
async function freellmapiRequest(path, body) {
  const base = process.env.FREELLMAPI_URL || 'http://avynt-freellmapi:3001/v1';
  const apiKey = process.env.FREELLMAPI_API_KEY;
  const headers = { 'Content-Type': 'application/json' };
  if (apiKey) headers['Authorization'] = `Bearer ${apiKey}`;
  const res = await fetch(`${base}${path}`, {
    method: body ? 'POST' : 'GET',
    headers,
    body: body ? JSON.stringify(body) : undefined
  });
  if (!res.ok) throw new Error(`FreeLLMAPI error: ${res.status}`);
  return res.json();
}

// ---------------------------------------------------------------------------
// Rotas: Autenticação
// ---------------------------------------------------------------------------
app.post('/api/v1/auth/register', async (req, res) => {
  const { email, name, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email e senha são obrigatórios' });
  }
  if (!pool) return res.status(500).json({ error: 'Banco não disponível' });

  const existing = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rows.length > 0) {
    return res.status(409).json({ error: 'Email já cadastrado' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const role = (await pool.query('SELECT COUNT(*) FROM users')).rows[0].count === '0' ? 'admin' : 'user';

  const insert = await pool.query(
    'INSERT INTO users (email, name, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING id, email, name, role',
    [email, name || '', passwordHash, role]
  );
  const user = insert.rows[0];

  const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
  await pool.query(
    'INSERT INTO sessions (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
    [user.id, Buffer.from(token).toString('base64'), new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)]
  );
  await auditLog(user.id, 'register', 'user', `Usuário ${email} cadastrado`);

  res.status(201).json({ user: { id: user.id, email: user.email, name: user.name, role: user.role }, token });
});

app.post('/api/v1/auth/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'Email e senha são obrigatórios' });
  if (!pool) return res.status(500).json({ error: 'Banco não disponível' });

  const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
  if (result.rows.length === 0) return res.status(401).json({ error: 'Credenciais inválidas' });

  const user = result.rows[0];
  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) return res.status(401).json({ error: 'Credenciais inválidas' });

  const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
  await pool.query(
    'INSERT INTO sessions (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
    [user.id, Buffer.from(token).toString('base64'), new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)]
  );
  await auditLog(user.id, 'login', 'user', `Usuário ${email} autenticado`);

  res.json({ user: { id: user.id, email: user.email, name: user.name, role: user.role }, token });
});

// ---------------------------------------------------------------------------
// Rotas: Usuários
// ---------------------------------------------------------------------------
app.get('/api/v1/users', authMiddleware, async (req, res) => {
  if (!pool) return res.status(500).json({ error: 'Banco não disponível' });
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Acesso restrito a administradores' });

  const result = await pool.query('SELECT id, email, name, role, created_at FROM users ORDER BY created_at DESC');
  res.json(result.rows);
});

// ---------------------------------------------------------------------------
// Rotas: Tarefas
// ---------------------------------------------------------------------------
app.post('/api/v1/tasks', authMiddleware, async (req, res) => {
  const { title, description } = req.body || {};
  if (!title) return res.status(400).json({ error: 'Título da tarefa é obrigatório' });
  if (!pool) return res.status(500).json({ error: 'Banco não disponível' });

  const insert = await pool.query(
    'INSERT INTO tasks (user_id, title, description, status) VALUES ($1, $2, $3, $4) RETURNING *',
    [req.user.id, title, description || '', 'pending']
  );
  const task = insert.rows[0];
  await auditLog(req.user.id, 'create_task', 'task', `Tarefa criada: ${title}`);

  res.status(201).json(task);
});

app.get('/api/v1/tasks', authMiddleware, async (req, res) => {
  if (!pool) return res.status(500).json({ error: 'Banco não disponível' });

  let query = 'SELECT * FROM tasks';
  const params = [];
  if (req.user.role !== 'admin') {
    query += ' WHERE user_id = $1';
    params.push(req.user.id);
  }
  query += ' ORDER BY created_at DESC';

  const result = await pool.query(query, params);
  res.json(result.rows);
});

app.get('/api/v1/tasks/:id', authMiddleware, async (req, res) => {
  if (!pool) return res.status(500).json({ error: 'Banco não disponível' });

  const result = await pool.query('SELECT * FROM tasks WHERE id = $1', [req.params.id]);
  if (result.rows.length === 0) return res.status(404).json({ error: 'Tarefa não encontrada' });

  const task = result.rows[0];
  if (req.user.role !== 'admin' && task.user_id !== req.user.id) {
    return res.status(403).json({ error: 'Acesso negado a esta tarefa' });
  }

  res.json(task);
});

app.patch('/api/v1/tasks/:id/status', authMiddleware, async (req, res) => {
  const { status } = req.body || {};
  const validStatuses = ['pending', 'queued', 'running', 'waiting_approval', 'completed', 'failed', 'cancelled'];
  if (!status || !validStatuses.includes(status)) {
    return res.status(400).json({ error: 'Status inválido' });
  }
  if (!pool) return res.status(500).json({ error: 'Banco não disponível' });

  const result = await pool.query(
    'UPDATE tasks SET status = $1, updated_at = NOW() WHERE id = $2 AND (user_id = $3 OR $4 = \'admin\') RETURNING *',
    [status, req.params.id, req.user.id, req.user.role]
  );
  if (result.rows.length === 0) return res.status(404).json({ error: 'Tarefa não encontrada ou sem permissão' });

  await auditLog(req.user.id, 'update_task_status', 'task', `Tarefa ${req.params.id} → ${status}`);
  res.json(result.rows[0]);
});

// ---------------------------------------------------------------------------
// Rotas: Modelos (via FreeLLMAPI)
// ---------------------------------------------------------------------------
app.get('/api/v1/models', authMiddleware, async (req, res) => {
  try {
    const data = await freellmapiRequest('/models');
    res.json(data);
  } catch (err) {
    res.status(502).json({ error: 'Falha ao consultar modelos via FreeLLMAPI', detail: err.message });
  }
});

app.post('/api/v1/chat/completions', authMiddleware, async (req, res) => {
  const { model, messages, ...rest } = req.body || {};
  if (!model || !messages) return res.status(400).json({ error: 'model e messages são obrigatórios' });

  try {
    const data = await freellmapiRequest('/chat/completions', {
      model,
      messages,
      ...rest
    });
    await auditLog(req.user.id, 'chat_completion', 'freellmapi', `Modelo: ${model}`);
    res.json(data);
  } catch (err) {
    res.status(502).json({ error: 'Falha no gateway de modelos', detail: err.message });
  }
});

// ---------------------------------------------------------------------------
// Rotas: Agentes / Workflows (stub de integração)
// ---------------------------------------------------------------------------
app.get('/api/v1/agents', authMiddleware, async (req, res) => {
  res.json([
    { id: 'hermes', name: 'Hermes', type: 'persistent_agent', status: 'available', description: 'Memória persistente e contexto' },
    { id: 'ruflo', name: 'RuFlo', type: 'orchestrator', status: 'available', description: 'Orquestração multiagente e swarms' },
    { id: 'openhands', name: 'OpenHands', type: 'execution_engine', status: 'available', description: 'Execução técnica em workspace isolado' }
  ]);
});

app.post('/api/v1/tasks/:id/execute', authMiddleware, async (req, res) => {
  const { agent = 'openhands' } = req.body || {};
  if (!pool) return res.status(500).json({ error: 'Banco não disponível' });

  const taskResult = await pool.query('SELECT * FROM tasks WHERE id = $1', [req.params.id]);
  if (taskResult.rows.length === 0) return res.status(404).json({ error: 'Tarefa não encontrada' });
  const task = taskResult.rows[0];
  if (req.user.role !== 'admin' && task.user_id !== req.user.id) {
    return res.status(403).json({ error: 'Acesso negado' });
  }

  await pool.query(
    'UPDATE tasks SET status = $1, agent = $2, updated_at = NOW() WHERE id = $3',
    ['queued', agent, req.params.id]
  );
  await auditLog(req.user.id, 'execute_task', 'task', `Tarefa ${req.params.id} enfileirada para agente ${agent}`);

  res.json({ taskId: task.id, status: 'queued', agent, message: 'Tarefa enfileirada para execução. Acompanhe via GET /api/v1/tasks/:id' });
});

// ---------------------------------------------------------------------------
// Rotas: Aprovações
// ---------------------------------------------------------------------------
app.post('/api/v1/approvals', authMiddleware, async (req, res) => {
  const { taskId, action } = req.body || {};
  if (!taskId || !action) return res.status(400).json({ error: 'taskId e action são obrigatórios' });
  if (!pool) return res.status(500).json({ error: 'Banco não disponível' });

  const insert = await pool.query(
    'INSERT INTO approvals (task_id, action, status) VALUES ($1, $2, $3) RETURNING *',
    [taskId, action, 'pending']
  );
  await auditLog(req.user.id, 'request_approval', 'approval', `Aprovação solicitada: ${action} para tarefa ${taskId}`);

  res.status(201).json(insert.rows[0]);
});

app.post('/api/v1/approvals/:id/decide', authMiddleware, async (req, res) => {
  const { decision } = req.body || {}; // 'approved' ou 'rejected'
  if (!decision || !['approved', 'rejected'].includes(decision)) {
    return res.status(400).json({ error: 'Decisão inválida (approved/rejected)' });
  }
  if (!pool) return res.status(500).json({ error: 'Banco não disponível' });

  const result = await pool.query(
    'UPDATE approvals SET status = $1, approver_id = $2, decided_at = NOW() WHERE id = $3 AND status = $4 RETURNING *',
    [decision, req.user.id, req.params.id, 'pending']
  );
  if (result.rows.length === 0) return res.status(404).json({ error: 'Aprovação não encontrada ou já decidida' });

  await auditLog(req.user.id, 'decide_approval', 'approval', `Aprovação ${req.params.id} → ${decision}`);
  res.json(result.rows[0]);
});

// ---------------------------------------------------------------------------
// Rotas: Auditoria
// ---------------------------------------------------------------------------
app.get('/api/v1/audit', authMiddleware, async (req, res) => {
  if (!pool) return res.status(500).json({ error: 'Banco não disponível' });
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Acesso restrito a administradores' });

  const result = await pool.query(
    'SELECT al.*, u.email FROM audit_log al LEFT JOIN users u ON al.user_id = u.id ORDER BY al.created_at DESC LIMIT 100'
  );
  res.json(result.rows);
});

// ---------------------------------------------------------------------------
// Inicialização
// ---------------------------------------------------------------------------
app.listen(PORT, '0.0.0.0', async () => {
  await initDb();
  console.log(`AVYNT Orchestrator API rodando na porta ${PORT}`);
});

module.exports = app;
