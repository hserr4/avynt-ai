# FreeLLMAPI — Gateway de Modelos IA

Serviço: `avynt-freellmapi`
Imagem: `ghcr.io/tashfeenahmed/freellmapi:latest`
Porta interna: 3001

## Função
Centraliza o acesso a modelos de IA por meio de um único endpoint OpenAI-compatible.

## Endpoints usados pelo AVYNT AI
- `GET /v1/models` — listar modelos disponíveis
- `POST /v1/chat/completions` — completions de chat
- `POST /v1/responses` — Respostas API (Codex/OpenAI)
- `POST /v1/messages` — Anthropic Messages-compatible

## Variáveis de ambiente (Coolify)
| Variável | Descrição | Obrigatório |
|---|---|---|
| `FREELLMAPI_API_KEY` | Chave unificada do FreeLLMAPI | Sim |

## Persistência
Volume: `avynt-freellmapi-db` (SQLite local, chaves encriptadas)

## Integração
Todos os agentes (OpenHands, Hermes, RuFlo) apontam para este gateway como provedor OpenAI-compatible.
