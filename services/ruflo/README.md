# RuFlo — Orquestrador Multiagente

Serviço: `avynt-ruflo`
Imagem: `node:20-alpine` + `ruflo@latest` (npm)
Comando: `npx ruflo mcp start`

## Função
Coordena agentes, delega tarefas, organiza workflows e swarms.

## Variáveis de ambiente (Coolify)
| Variável | Descrição | Obrigatório |
|---|---|---|
| `RUFLO_MODEL_PROVIDER` | Provedor de modelo (freellmapi) | Não (default: freellmapi) |
| `RUFLO_LLM_BASE_URL` | URL do FreeLLMAPI | Sim |
| `OPENAI_API_KEY` | Chave do gateway | Sim |

## Persistência
Volume: `avynt-ruflo-memory` (AgentDB + HNSW vector search)

## Integração
- Integração nativa com OpenHands **não confirmada** — adaptador próprio necessário (ver `integrations/ruflo-openhands`)
- Integração com Hermes via API/documentação oficial
- Usa FreeLLMAPI como provedor de LLM
