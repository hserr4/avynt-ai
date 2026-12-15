# Adaptador: Orchestrator → OpenHands

Status: **Planejado** (stub)

O Orchestrator dispara tarefas via API REST do OpenHands Agent Server:
- `POST /api/conversations` — criar sessão de execução
- `POST /api/conversations/{id}/messages` — enviar instrução
- WebSocket — streaming de eventos

Variáveis necessárias: `OH_SERVER_URL`, `OH_SESSION_API_KEYS_0`.
