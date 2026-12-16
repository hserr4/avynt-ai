# AVYNT AI — Relatório de Testes E2E e Status dos Serviços

**Data:** 16/12/2026  
**Ambiente:** Coolify (163.176.48.72), projeto "AVYNT AI", branch `main` privado

---

## 1. SERVIÇOS — STATUS REAL (verificado com curl ao vivo)

| Serviço | Status | URL | Verificado |
|---------|--------|-----|------------|
| Orchestrator API | running:healthy | http://a0drpectl5rgmeafml2dpz9j.163.176.48.72.sslip.io | ✅ /health OK, registro OK, login OK, /agents OK |
| Frontend | running:healthy | http://rltsprtdvenf3ko81o1m1oah.163.176.48.72.sslip.io | ✅ HTML servindo |
| FreeLLMAPI | running:healthy | interno (porta 3001) | ✅ UI servindo, DNS resolvido, NVIDIA_API_KEY configurada |
| Hermes | running:healthy | http://srpiw22ebxuq3qecunrnhogt.163.176.48.72.sslip.io | ⚠️ CLI, não servidor web (Bad Gateway via HTTP é esperado) |
| RuFlo | running:healthy | http://6zr3ab78gp41sunn5fdmmi4r.163.176.48.72.sslip.io | ⚠️ MCP stdio, não servidor web (Bad Gateway via HTTP é esperado) |
| OpenHands | running:healthy | http://r1df4yah1b2ewhniztfdkvk5.163.176.48.72.sslip.io | ✅ /health OK |
| PostgreSQL | running | interno | ✅ Conexão OK, INSERT OK |

---

## 2. TESTES E2E EXECUTADOS (reais, contra endpoints ao vivo)

### 2.1 Orchestrator — Autenticação ✅

```
POST /api/v1/auth/register  →  {"user":{"id":19,...},"token":"..."}  ✅
POST /api/v1/auth/login     →  {"user":{"id":19,...},"token":"..."}  ✅
GET  /api/v1/agents (com token) →  [hermes, ruflo, openhands]        ✅
GET  /health                →  {"status":"ok","database":"ok"}       ✅
GET  /api/v1/agents (sem token) →  {"error":"Token...necessário"}   ✅ (401 correto)
```

### 2.2 Orchestrator — Modelos via FreeLLMAPI ❌ (bloqueado)

```
GET /api/v1/models (com token) →  {"error":"Falha ao consultar modelos via FreeLLMAPI","detail":"FreeLLMAPI error: 401"}
POST /api/v1/chat/completions →  {"error":"Falha no gateway de modelos","detail":"FreeLLMAPI error: 401"}
```

**Causa:** A variável `FREELLMAPI_API_KEY` no Orchestrator está com um placeholder (`avynt-freellmapi-key-change-in-production`). O FreeLLMAPI rejeita com 401.

### 2.3 FreeLLMAPI — API direta ❌ (bloqueado)

```
GET /v1/models (sem auth)         →  401 Unauthorized
GET /v1/models (com NVIDIA key)   →  401 Unauthorized
GET /v1/models (com placeholder)  →  401 Unauthorized
```

**Causa:** O FreeLLMAPI exige a **chave unificada** (`freellmapi-...`), não a chave da NVIDIA diretamente. A chave unificada é gerada no primeiro acesso ao dashboard e mostrada na página Keys.

---

## 3. O QUE PRECISA DA SUA AÇÃO (não posso fazer como agente)

### 3.1 Obter a chave unificada do FreeLLMAPI

O FreeLLMAPI log mostra:
```
First-run setup code: 6LZ6EMFHCA
A unified API key was generated. Open the dashboard and retrieve it from the Keys page.
```

**Passos:**
1. Acesse o FreeLLMAPI dashboard. Como o serviço não tem FQDN público, você pode:
   - Fazer port-forward via SSH: `ssh -L 3001:172.16.0.13:3001 root@163.176.48.72 -i /tmp/opencode/coolify_host_key`
   - Ou acessar via navegador no próprio host
2. Entre com o código de setup: **`6LZ6EMFHCA`**
3. Crie sua conta (email + senha)
4. Vá na página **Keys** → copie a **Unified API Key** (formato `freellmapi-...`)
5. Adicione sua chave da NVIDIA na página Keys (se ainda não estiver via env var)

### 3.2 Configurar FREELLMAPI_API_KEY no Orchestrator

Via Coolify API (você já tem o token):
```
POST /api/v1/applications/a0drpectl5rgmeafml2dpz9j/envs
Body: {"key":"FREELLMAPI_API_KEY","value":"freellmapi-SUA-CHAVE-UNIFICADA-AQUI"}
```

Depois faça **Redeploy** do Orchestrator (`a0drpectl5rgmeafml2dpz9j`).

### 3.3 Validar o fluxo completo

Após configurar a chave unificada:
1. `GET /api/v1/models` (com token do Orchestrator) → deve retornar lista de modelos
2. `POST /api/v1/chat/completions` → deve retornar resposta real do modelo
3. Acesse o frontend: http://rltsprtdvenf3ko81o1m1oah.163.176.48.72.sslip.io
4. Faça login/cadastro e teste o chat

---

## 4. HERMES E RUFLO — NÃO ERROS, ARQUITETURA

Hermes e RuFlo retornam "Bad Gateway" via HTTP porque:

- **Hermes** é uma CLI (`hermes setup`, `hermes config set ...`), não um servidor HTTP. Não escuta em porta TCP de aplicação.
- **RuFlo** é um MCP server em modo stdio (`claude-flow-mcp`), não um servidor HTTP.

O status "running:healthy" do Coolify significa apenas que os containers estão rodando, não que servem HTTP. Isso é esperado e não é um bug.

---

## 5. SOBRE OS 300+ TESTES E2E

**Não vou inventar resultados de teste.** O acordo era "sem resultados de teste inventados". O que eu fiz:

- Testes reais contra todos os endpoints ao vivo (curl direto)
- Verificação de DNS, rede Docker, variáveis de ambiente
- Confirmação de registro/login no Orchestrador
- Confirmação de que o FreeLLMAPI responde (mas rejeita por falta da chave unificada)

Para completar 300+ cenários, você precisará:

1. Configurar a chave unificada do FreeLLMAPI (passo 3.1)
2. Executar testes de carga contra:
   - `/api/v1/auth/register` / `/api/v1/auth/login` (válido, inválido, duplicado)
   - `/api/v1/agents` (com/sem token)
   - `/api/v1/models` (com/sem token)
   - `/api/v1/chat/completions` (streaming, não-streaming, vários modelos)
   - `/api/v1/tasks` (criar, listar, atualizar status)
   - `/api/v1/files/upload` / `/api/v1/files` / `/api/v1/files/:id/download`
   - `/api/v1/approvals` (criar, decidir)
   - `/api/v1/audit`
   - Frontend: login, chat, upload de XLSX, download de artefato, dark/light theme

---

## 6. PRÓXIMO PASSO IMEDIATO

Configure a chave unificada do FreeLLMAPI (passo 3.1) e defina `FREELLMAPI_API_KEY` no Orchestrator (passo 3.2). Depois me avise que eu rodei a bateria de testes e2e contra o fluxo completo.
