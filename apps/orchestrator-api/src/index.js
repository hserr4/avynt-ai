'use strict';

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { Pool } = require('pg');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const fetch = require('node-fetch');
const multer = require('multer');
const rateLimit = require('express-rate-limit');
const swaggerJsdoc = require('swagger-jsdoc');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const Joi = require('joi');

const swaggerOptions = require('../docs/swagger/swagger');
const swaggerSpec = swaggerJsdoc(swaggerOptions);

const app = express();
app.set('trust proxy', 1); // atrás do Traefik/Coolify — X-Forwarded-For válido
const PORT = process.env.ORCHESTRATOR_PORT || 3000;
const JWT_SECRET = process.env.NEXTAUTH_SECRET;
if (!JWT_SECRET) {
  throw new Error('NEXTAUTH_SECRET environment variable must be defined');
}
const DATABASE_URL = process.env.DATABASE_URL;
const UPLOAD_DIR = process.env.UPLOAD_DIR || './uploads';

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
      csrf_token VARCHAR(255),
      expires_at TIMESTAMP NOT NULL,
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);

  await pool.query('ALTER TABLE sessions ADD COLUMN IF NOT EXISTS csrf_token VARCHAR(255)');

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

  await pool.query(`
    CREATE TABLE IF NOT EXISTS files (
      id VARCHAR(255) PRIMARY KEY,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      original_name VARCHAR(255) NOT NULL,
      stored_name VARCHAR(255) NOT NULL,
      mime_type VARCHAR(100) NOT NULL,
      size INTEGER NOT NULL,
      path VARCHAR(500) NOT NULL,
      task_id INTEGER REFERENCES tasks(id) ON DELETE SET NULL,
      created_at TIMESTAMP DEFAULT NOW()
    );
  `);

  console.log('Banco de dados inicializado com sucesso.');
}

// ---------------------------------------------------------------------------
// Middleware
// ---------------------------------------------------------------------------
app.use(helmet());
app.use(helmet.contentSecurityPolicy({
  directives: {
    defaultSrc: ["'self'"],
    scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
    styleSrc: ["'self'", "'unsafe-inline'"],
    imgSrc: ["'self'", "data:", "https:"],
    connectSrc: ["'self'"],
    fontSrc: ["'self'"],
    objectSrc: ["'none'"],
    mediaSrc: ["'self'"],
    frameSrc: ["'none'"],
  },
}));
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

async function authAndCsrfMiddleware(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth || !auth.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Token de autenticação necessário' });
  }
  const token = auth.substring(7);
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
  } catch (err) {
    return res.status(401).json({ error: 'Token inválido ou expirado' });
  }

  const mutatingMethods = ['POST', 'PUT', 'PATCH', 'DELETE'];
  if (!mutatingMethods.includes(req.method)) return next();

  const csrfToken = req.headers['x-csrf-token'];
  if (!csrfToken) {
    const tokenHash = Buffer.from(token).toString('base64');
    await auditLog(null, 'csrf_missing', 'security', `Requisição ${req.method} ${req.originalUrl} sem CSRF token (token_hash: ${tokenHash})`);
    return res.status(403).json({ error: 'CSRF token necessário' });
  }

  const tokenHash = Buffer.from(token).toString('base64');
  if (!pool) return res.status(500).json({ error: 'Banco não disponível' });

  try {
    const result = await pool.query(
      'SELECT csrf_token FROM sessions WHERE token_hash = $1 AND expires_at > NOW()',
      [tokenHash]
    );
    if (result.rows.length === 0 || result.rows[0].csrf_token !== csrfToken) {
      const tokenHash2 = Buffer.from(token).toString('base64');
      await auditLog(null, 'csrf_invalid', 'security', `Requisição ${req.method} ${req.originalUrl} com CSRF token inválido (token_hash: ${tokenHash2})`);
      return res.status(403).json({ error: 'CSRF token inválido' });
    }
    next();
  } catch (e) {
    res.status(500).json({ error: 'Erro interno' });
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
// Rate limiting
// ---------------------------------------------------------------------------
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { error: 'Muitas tentativas. Tente novamente em 15 minutos.' }
});

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { error: 'Limite de requisições excedido. Tente novamente em 15 minutos.' }
});

// ---------------------------------------------------------------------------
// Validação Joi para rotas de entrada
// ---------------------------------------------------------------------------
const schemaLogin = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(8).max(128).required(),
});

const schemaRegister = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(8).max(128).required(),
  name: Joi.string().max(255).optional().allow(''),
});

const schemaTask = Joi.object({
  title: Joi.string().min(1).max(500).required(),
  description: Joi.string().max(10000).optional().allow(''),
});

const schemaTaskStatus = Joi.object({
  status: Joi.string().valid('pending', 'queued', 'running', 'waiting_approval', 'completed', 'failed', 'cancelled').required(),
});

const schemaChat = Joi.object({
  model: Joi.string().min(1).required(),
  messages: Joi.array().items(Joi.object({
    role: Joi.string().valid('user', 'assistant', 'system').required(),
    content: Joi.string().required(),
  })).min(1).required(),
  temperature: Joi.number().min(0).max(2).optional(),
  max_tokens: Joi.number().min(1).max(32768).optional(),
  stream: Joi.boolean().optional(),
});

const schemaApproval = Joi.object({
  taskId: Joi.number().integer().positive().required(),
  action: Joi.string().min(1).max(255).required(),
});

const schemaApprovalDecide = Joi.object({
  decision: Joi.string().valid('approved', 'rejected').required(),
});

function validate(schema) {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, { abortEarly: false });
    if (error) {
      return res.status(400).json({
        error: 'Dados de entrada inválidos',
        details: error.details.map(d => d.message)
      });
    }
    req.body = value;
    next();
  };
}

// ---------------------------------------------------------------------------
// Upload directory
// ---------------------------------------------------------------------------
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const upload = multer({
  dest: UPLOAD_DIR,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'text/plain',
      'image/png',
      'image/jpeg',
      'image/webp'
    ];
    if (!allowed.includes(file.mimetype)) {
      return cb(new Error('Tipo de arquivo não permitido'), false);
    }
    cb(null, true);
  }
});

// ---------------------------------------------------------------------------
// Healthcheck
// ---------------------------------------------------------------------------
app.get('/health', async (req, res) => {
  let db = 'unknown';
  let freellmapi = 'unknown';
  if (pool) {
    try {
      await pool.query('SELECT 1');
      db = 'ok';
    } catch (e) {
      db = 'error';
    }
  }
  const freellmapiUrl = process.env.FREELLMAPI_URL || 'http://avynt-freellmapi:3001/v1';
  try {
    await fetch(`${freellmapiUrl}/models`, {
      method: 'GET',
      headers: {
        ...(process.env.FREELLMAPI_API_KEY ? { Authorization: `Bearer ${process.env.FREELLMAPI_API_KEY}` } : {}),
      },
      signal: AbortSignal.timeout(5000),
    });
    freellmapi = 'ok';
  } catch (e) {
    freellmapi = 'error';
  }
  const overall = db === 'ok' && freellmapi === 'ok' ? 'ok' : 'degraded';
  res.json({
    service: 'avynt-orchestrator-api',
    status: overall,
    version: '1.0.0',
    database: db,
    freellmapi: freellmapi,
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
  const timeoutMs = body && path.includes('chat') ? 120000 : 30000;
  const res = await fetch(`${base}${path}`, {
    method: body ? 'POST' : 'GET',
    headers,
    body: body ? JSON.stringify(body) : undefined,
    timeout: timeoutMs
  });
  if (!res.ok) throw new Error(`FreeLLMAPI error: ${res.status}`);
  return res.json();
}

// ---------------------------------------------------------------------------
// Rotas: Autenticação
// ---------------------------------------------------------------------------
app.post('/api/v1/auth/register', authLimiter, validate(schemaRegister), async (req, res) => {
  const { email, name, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Email e senha são obrigatórios' });
  }
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return res.status(400).json({ error: 'Email inválido' });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'A senha deve ter no mínimo 8 caracteres' });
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
  const csrfToken = crypto.randomBytes(32).toString('hex');
  await pool.query(
    'INSERT INTO sessions (user_id, token_hash, csrf_token, expires_at) VALUES ($1, $2, $3, $4)',
    [user.id, Buffer.from(token).toString('base64'), csrfToken, new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)]
  );
  await auditLog(user.id, 'register', 'user', `Usuário ${email} cadastrado`);

  res.status(201).json({ user: { id: user.id, email: user.email, name: user.name, role: user.role }, token, csrfToken });
});

app.post('/api/v1/auth/login', authLimiter, validate(schemaLogin), async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: 'Email e senha são obrigatórios' });
  if (!pool) return res.status(500).json({ error: 'Banco não disponível' });

  const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
  if (result.rows.length === 0) {
    await auditLog(null, 'login_failed', 'security', `Tentativa de login com email inexistente: ${email}`);
    return res.status(401).json({ error: 'Credenciais inválidas' });
  }

  const user = result.rows[0];
  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    await auditLog(user.id, 'login_failed', 'security', `Tentativa de login com senha incorreta: ${email}`);
    return res.status(401).json({ error: 'Credenciais inválidas' });
  }

  const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
  const csrfToken = crypto.randomBytes(32).toString('hex');
  await pool.query(
    'INSERT INTO sessions (user_id, token_hash, csrf_token, expires_at) VALUES ($1, $2, $3, $4)',
    [user.id, Buffer.from(token).toString('base64'), csrfToken, new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)]
  );
  await auditLog(user.id, 'login', 'user', `Usuário ${email} autenticado`);

  res.json({ user: { id: user.id, email: user.email, name: user.name, role: user.role }, token, csrfToken });
});

app.post('/api/v1/auth/logout', authAndCsrfMiddleware, async (req, res) => {
  const token = req.headers.authorization.substring(7);
  try {
    await pool.query(
      'DELETE FROM sessions WHERE token_hash = $1',
      [Buffer.from(token).toString('base64')]
    );
  } catch (e) {
    // Ignore deletion errors
  }
  await auditLog(req.user.id, 'logout', 'user', `Usuário ${req.user.email} fez logout`);
  res.json({ message: 'Logout realizado com sucesso' });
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
app.post('/api/v1/tasks', authAndCsrfMiddleware, validate(schemaTask), async (req, res) => {
  let { title, description } = req.body || {};
  if (title === undefined || title === null || title === '') {
    return res.status(400).json({ error: 'Título da tarefa é obrigatório' });
  }
  if (typeof title === 'number' || typeof title === 'boolean') title = String(title);
  if (typeof title !== 'string') return res.status(400).json({ error: 'Título da tarefa é obrigatório' });
  if (!pool) return res.status(500).json({ error: 'Banco não disponível' });

  try {
    const insert = await pool.query(
      'INSERT INTO tasks (user_id, title, description, status) VALUES ($1, $2, $3, $4) RETURNING *',
      [req.user.id, title.slice(0, 500), String(description || '').slice(0, 10000), 'pending']
    );
    const task = insert.rows[0];
    await auditLog(req.user.id, 'create_task', 'task', `Tarefa criada: ${title.slice(0, 100)}`);

    res.status(201).json(task);
  } catch (err) {
    return res.status(400).json({ error: 'Dados da tarefa inválidos' });
  }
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

  try {
    const result = await pool.query('SELECT * FROM tasks WHERE id = $1', [req.params.id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Tarefa não encontrada' });

    const task = result.rows[0];
    if (req.user.role !== 'admin' && task.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Acesso negado a esta tarefa' });
    }

    res.json(task);
  } catch (err) {
    return res.status(400).json({ error: 'ID de tarefa inválido' });
  }
});

app.patch('/api/v1/tasks/:id/status', authAndCsrfMiddleware, validate(schemaTaskStatus), async (req, res) => {
  const { status } = req.body || {};
  const validStatuses = ['pending', 'queued', 'running', 'waiting_approval', 'completed', 'failed', 'cancelled'];
  if (!status || !validStatuses.includes(status)) {
    return res.status(400).json({ error: 'Status inválido' });
  }
  if (!pool) return res.status(500).json({ error: 'Banco não disponível' });

  try {
    const result = await pool.query(
      'UPDATE tasks SET status = $1, updated_at = NOW() WHERE id = $2 AND (user_id = $3 OR $4 = \'admin\') RETURNING *',
      [status, req.params.id, req.user.id, req.user.role]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Tarefa não encontrada ou sem permissão' });

    await auditLog(req.user.id, 'update_task_status', 'task', `Tarefa ${req.params.id} → ${status}`);
    res.json(result.rows[0]);
  } catch (err) {
    return res.status(400).json({ error: 'ID de tarefa inválido' });
  }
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

app.post('/api/v1/chat/completions', authAndCsrfMiddleware, validate(schemaChat), async (req, res) => {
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
  const agents = [
    { id: 'hermes', name: 'Hermes', type: 'persistent_agent', description: 'Memória persistente e contexto', url: 'http://srpiw22ebxuq3qecunrnhogt.163.176.48.72.sslip.io/health' },
    { id: 'ruflo', name: 'RuFlo', type: 'orchestrator', description: 'Orquestração multiagente e swarms', url: 'http://6zr3ab78gp41sunn5fdmmi4r.163.176.48.72.sslip.io/health' },
    { id: 'openhands', name: 'OpenHands', type: 'execution_engine', description: 'Execução técnica em workspace isolado', url: 'http://r1df4yah1b2ewhniztfdkvk5.163.176.48.72.sslip.io/health' },
  ];

  const results = await Promise.all(agents.map(async (agent) => {
    try {
      const resp = await fetch(agent.url, { signal: AbortSignal.timeout(5000) });
      const status = resp.ok ? 'available' : 'unhealthy';
      return { ...agent, status, lastCheck: new Date().toISOString() };
    } catch (e) {
      return { ...agent, status: 'unavailable', lastCheck: new Date().toISOString(), error: e.message };
    }
  }));

  res.json(results);
});

app.post('/api/v1/tasks/:id/execute', authAndCsrfMiddleware, async (req, res) => {
  const { agent = 'openhands' } = req.body || {};
  if (!pool) return res.status(500).json({ error: 'Banco não disponível' });

  try {
    const taskResult = await pool.query('SELECT * FROM tasks WHERE id = $1', [req.params.id]);
    if (taskResult.rows.length === 0) return res.status(404).json({ error: 'Tarefa não encontrada' });
    const task = taskResult.rows[0];
    if (req.user.role !== 'admin' && task.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Acesso negado' });
    }

    if (agent === 'openhands') {
      const OH_URL = 'http://r1df4yah1b2ewhniztfdkvk5.163.176.48.72.sslip.io:8081';
      const OH_API_KEY = process.env.OH_SESSION_API_KEYS_0;

      try {
        // Criar conversa no OpenHands com formato correto da API
        const convResp = await fetch(`${OH_URL}/api/conversations`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(OH_API_KEY ? { 'X-Session-API-Key': OH_API_KEY } : {}),
          },
          body: JSON.stringify({
            workspace: { working_dir: '/workspace' },
            task_id: task.id,
            task_title: task.title,
            task_description: task.description,
            agent: {
              name: 'Agent',
              kind: 'Agent',
              llm: {
                model: 'nemotron-3.5-lightning-30b-a3b',
                base_url: process.env.FREELLMAPI_URL || 'http://avynt-freellmapi:3001/v1',
                api_key: process.env.FREELLMAPI_API_KEY,
              },
            },
          }),
          signal: AbortSignal.timeout(15000),
        });

        if (!convResp.ok) {
          const errText = await convResp.text();
          throw new Error(`OpenHands conversation creation failed: ${convResp.status} ${errText}`);
        }

        const convData = await convResp.json();
        const conversationId = convData.conversation_id || convData.id;

        // Enviar instrução para o agente via ask_agent
        const msgResp = await fetch(`${OH_URL}/api/conversations/${conversationId}/ask_agent`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(OH_API_KEY ? { 'X-Session-API-Key': OH_API_KEY } : {}),
          },
          body: JSON.stringify({
            question: task.description || task.title,
            role: 'user',
          }),
          signal: AbortSignal.timeout(60000),
        });

        if (!msgResp.ok) {
          const errText = await msgResp.text();
          throw new Error(`OpenHands message send failed: ${msgResp.status} ${errText}`);
        }

        await pool.query(
          'UPDATE tasks SET status = $1, agent = $2, updated_at = NOW() WHERE id = $3',
          ['running', agent, req.params.id]
        );
        await auditLog(req.user.id, 'execute_task', 'task', `Tarefa ${req.params.id} enviada para OpenHands (conversa ${conversationId})`);

        res.json({
          taskId: task.id,
          status: 'running',
          agent: 'openhands',
          conversationId,
          message: 'Tarefa enviada para execução pelo OpenHands. Acompanhe via GET /api/v1/tasks/:id',
        });
      } catch (e) {
        await pool.query(
          'UPDATE tasks SET status = $1, agent = $2, updated_at = NOW() WHERE id = $3',
          ['failed', agent, req.params.id]
        );
        await auditLog(req.user.id, 'execute_task_failed', 'task', `Tarefa ${req.params.id} falhou no OpenHands: ${e.message}`);
        res.status(502).json({ error: 'Falha ao executar tarefa via OpenHands', detail: e.message });
      }
    } else {
      // Hermes e RuFlo ainda não têm endpoints HTTP implementados
      await pool.query(
        'UPDATE tasks SET status = $1, agent = $2, updated_at = NOW() WHERE id = $3',
        ['failed', agent, req.params.id]
      );
      await auditLog(req.user.id, 'execute_task_failed', 'task', `Tarefa ${req.params.id} não pôde ser executada: agente ${agent} não integrado`);
      res.status(501).json({ error: `Agente ${agent} não está integrado para execução de tarefas`, available: ['openhands'] });
    }
  } catch (err) {
    return res.status(400).json({ error: 'ID de tarefa inválido' });
  }
});

// ---------------------------------------------------------------------------
// Rotas: Aprovações
// ---------------------------------------------------------------------------
app.get('/api/v1/approvals', authMiddleware, async (req, res) => {
  if (!pool) return res.status(500).json({ error: 'Banco não disponível' });
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Acesso restrito a administradores' });
  const result = await pool.query('SELECT * FROM approvals ORDER BY created_at DESC');
  res.json(result.rows);
});

app.post('/api/v1/approvals', authAndCsrfMiddleware, validate(schemaApproval), async (req, res) => {
  const { taskId, action } = req.body || {};
  if (!taskId || !action) return res.status(400).json({ error: 'taskId e action são obrigatórios' });
  if (!pool) return res.status(500).json({ error: 'Banco não disponível' });

  try {
    const insert = await pool.query(
      'INSERT INTO approvals (task_id, action, status) VALUES ($1, $2, $3) RETURNING *',
      [taskId, action, 'pending']
    );
    await auditLog(req.user.id, 'request_approval', 'approval', `Aprovação solicitada: ${action} para tarefa ${taskId}`);

    res.status(201).json(insert.rows[0]);
  } catch (err) {
    return res.status(400).json({ error: 'taskId inválido ou tarefa inexistente' });
  }
});

app.post('/api/v1/approvals/:id/decide', authAndCsrfMiddleware, validate(schemaApprovalDecide), async (req, res) => {
  const { decision } = req.body || {}; // 'approved' ou 'rejected'
  if (!decision || !['approved', 'rejected'].includes(decision)) {
    return res.status(400).json({ error: 'Decisão inválida (approved/rejected)' });
  }
  if (!pool) return res.status(500).json({ error: 'Banco não disponível' });

  try {
    const result = await pool.query(
      'UPDATE approvals SET status = $1, approver_id = $2, decided_at = NOW() WHERE id = $3 AND status = $4 RETURNING *',
      [decision, req.user.id, req.params.id, 'pending']
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Aprovação não encontrada ou já decidida' });

    await auditLog(req.user.id, 'decide_approval', 'approval', `Aprovação ${req.params.id} → ${decision}`);
    res.json(result.rows[0]);
  } catch (err) {
    return res.status(400).json({ error: 'ID de aprovação inválido' });
  }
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

app.post('/api/v1/admin/rotate-keys', authMiddleware, async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Acesso restrito a administradores' });
  }
  if (!pool) return res.status(500).json({ error: 'Banco não disponível' });

  try {
    // Invalida todas as sessões ativas, forçando novo login
    await pool.query('DELETE FROM sessions');
    await auditLog(req.user.id, 'rotate_keys', 'security', 'Rotação de chaves: todas as sessões invalidadas');
    res.json({ message: 'Chaves rotacionadas. Todas as sessões foram invalidadas. Faça login novamente.' });
  } catch (e) {
    res.status(500).json({ error: 'Erro ao rotacionar chaves' });
  }
});

// ---------------------------------------------------------------------------
// OpenAPI Documentation
// ---------------------------------------------------------------------------
app.get('/api/v1/openapi.json', (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  res.send(swaggerSpec);
});

app.get('/api/v1/docs', (req, res) => {
  res.send(`<!DOCTYPE html>
<html>
<head>
  <title>AVYNT API Docs</title>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@5.9.0/swagger-ui.css"/>
</head>
<body>
  <div id="swagger-ui"></div>
  <script src="https://unpkg.com/swagger-ui-dist@5.9.0/swagger-ui-bundle.js"></script>
  <script src="https://unpkg.com/swagger-ui-dist@5.9.0/swagger-ui-standalone-preset.js"></script>
  <script>
    const ui = SwaggerUIBundle({
      url: '/api/v1/openapi.json',
      dom_id: '#swagger-ui',
      presets: [SwaggerUIBundle.presets.apis, SwaggerUIStandalonePreset],
      layout: 'StandaloneLayout',
      deepLinking: true,
      showExtensions: true,
      showCommonExtensions: true,
      validatorUrl: null
    });
    window.ui = ui;
  </script>
</body>
</html>`);
});

// ---------------------------------------------------------------------------
// Rotas: Arquivos
// ---------------------------------------------------------------------------
app.post('/api/v1/files/upload', authAndCsrfMiddleware, upload.single('file'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Nenhum arquivo enviado' });
  if (!pool) return res.status(500).json({ error: 'Banco não disponível' });

  const fileId = uuidv4();
  const filePath = path.join(UPLOAD_DIR, req.file.filename);
  const fs = require('fs');

  await pool.query(
    `CREATE TABLE IF NOT EXISTS files (
      id VARCHAR(255) PRIMARY KEY,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      original_name VARCHAR(255) NOT NULL,
      stored_name VARCHAR(255) NOT NULL,
      mime_type VARCHAR(100) NOT NULL,
      size INTEGER NOT NULL,
      path VARCHAR(500) NOT NULL,
      task_id INTEGER REFERENCES tasks(id) ON DELETE SET NULL,
      created_at TIMESTAMP DEFAULT NOW()
    )`
  );

  await pool.query(
    'INSERT INTO files (id, user_id, original_name, stored_name, mime_type, size, path) VALUES ($1, $2, $3, $4, $5, $6, $7)',
    [fileId, req.user.id, req.file.originalname, req.file.filename, req.file.mimetype, req.file.size, filePath]
  );

  await auditLog(req.user.id, 'upload_file', 'file', `Arquivo: ${req.file.originalname}`);

  res.status(201).json({
    id: fileId,
    original_name: req.file.originalname,
    mime_type: req.file.mimetype,
    size: req.file.size,
    message: 'Arquivo enviado com sucesso'
  });
});

app.get('/api/v1/files', authMiddleware, async (req, res) => {
  if (!pool) return res.status(500).json({ error: 'Banco não disponível' });

  let query = 'SELECT id, original_name, mime_type, size, created_at, task_id FROM files';
  const params = [];
  if (req.user.role !== 'admin') {
    query += ' WHERE user_id = $1';
    params.push(req.user.id);
  }
  query += ' ORDER BY created_at DESC';

  const result = await pool.query(query, params);
  res.json(result.rows);
});

app.get('/api/v1/files/:id/download', authMiddleware, async (req, res) => {
  if (!pool) return res.status(500).json({ error: 'Banco não disponível' });

  try {
    const result = await pool.query(
      'SELECT * FROM files WHERE id = $1',
      [req.params.id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Arquivo não encontrado' });

    const file = result.rows[0];
    if (req.user.role !== 'admin' && file.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Acesso negado a este arquivo' });
    }

    res.download(file.path, file.original_name, (err) => {
      if (err && !res.headersSent) {
        res.status(404).json({ error: 'Arquivo não encontrado no disco' });
      }
    });
  } catch (err) {
    return res.status(400).json({ error: 'ID de arquivo inválido' });
  }
});

// ---------------------------------------------------------------------------
// Inicialização
// ---------------------------------------------------------------------------
// Middleware de erros: retorna JSON para requisições JSON (evita HTML de erro)
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.status || err.statusCode || 500;
  if (req.accepts('json') && !req.accepts('html')) {
    return res.status(status).json({ error: err.message || 'Erro interno' });
  }
  if (req.is('application/json')) {
    return res.status(status).json({ error: err.message || 'Erro interno' });
  }
  res.status(status).send(err.message || 'Erro interno');
});

// Proteção: erros assíncronos não podem derrubar o processo (container restart → Bad Gateway)
process.on('unhandledRejection', (reason) => {
  console.error('[unhandledRejection]', reason && reason.stack ? reason.stack : reason);
});
process.on('uncaughtException', (err) => {
  console.error('[uncaughtException]', err && err.stack ? err.stack : err);
});

// Wrapper centralizado: toda rota async com erro rejeitado vira resposta JSON via error middleware
(function wrapAsyncRoutes(expressApp) {
  const stack = expressApp._router && expressApp._router.stack;
  if (!stack) return;
  for (const layer of stack) {
    if (!layer.route) continue;
    for (const r of layer.route.stack) {
      const fn = r.handle;
      if (typeof fn === 'function' && fn.length >= 2) {
        r.handle = function wrapped(req, res, next) {
          try {
            const out = fn.call(this, req, res, next);
            if (out && typeof out.catch === 'function') out.catch(next);
          } catch (err) {
            next(err);
          }
        };
      }
    }
  }
})(app);

app.listen(PORT, '0.0.0.0', async () => {
  await initDb();
  console.log(`AVYNT Orchestrator API rodando na porta ${PORT}`);
});

module.exports = app;
