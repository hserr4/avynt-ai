# Adaptador: Orchestrator → FreeLLMAPI

Status: **Implementado** no `apps/orchestrator-api/src/index.js`

Endpoints:
- `GET /api/v1/models` — proxy para `GET /v1/models`
- `POST /api/v1/chat/completions` — proxy para `POST /v1/chat/completions`

Autenticação: JWT do Orchestrator + chave do FreeLLMAPI no cabeçalho de saída.
