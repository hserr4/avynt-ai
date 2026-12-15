# Hermes — Agente Persistente

Serviço: `avynt-hermes`
Imagem: `node:20-alpine` + `hermes-agent@latest` (npm)
Variável de storage: `HERMES_HOME` (montado em volume)

## Função
Memória persistente, contexto, skills e execução de tarefas compatíveis.

## Variáveis de ambiente (Coolify)
| Variável | Descrição | Obrigatório |
|---|---|---|
| `HERMES_HOME` | Diretório de memória/skills | Sim (mapeado para volume) |
| `OPENAI_BASE_URL` | URL do FreeLLMAPI | Sim |
| `OPENAI_API_KEY` | Chave do gateway | Sim |

## Persistência
Volume: `avynt-hermes-memory` montado em `${HERMES_HOME}`

## Integração
- Recebe contexto do Orchestrator API
- Usa FreeLLMAPI como provedor de modelo
- Memória isolada por usuário (controlada pelo backend)
