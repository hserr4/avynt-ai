# OpenHands Agent Server — Motor de Execução

Serviço: `avynt-openhand`
Imagem: `docker.io/openhands/agent-server:latest`
Porta interna: 8000

## Função
Execução técnica de tarefas em workspace isolado: criar/editar arquivos, código, planilhas, scripts.

## Variáveis de ambiente (Coolify)
| Variável | Descrição | Obrigatório |
|---|---|---|
| `OH_SESSION_API_KEYS_0` | Chave de sessão da API | Sim |
| `OH_SECRET_KEY` | Chave de criptografia (estável entre reinícios) | Sim |
| `OH_WORKSPACE_DIR` | Diretório de trabalho | Não (default: /workspace) |

## Persistência
Volume: `avynt-openhand-workspace` montado em `/workspace`

## API
- `GET /health` — healthcheck
- `GET /ready` — readiness
- `GET /server_info` — versão e ferramentas
- `/api/*` — conversas, arquivos, comandos (auth: `X-Session-API-Key`)
- OpenAI-compatible: `/v1/chat/completions`, `/v1/responses`

## Isolamento
Executa em workspace isolado. Sem acesso direto ao host ou serviços internos.
