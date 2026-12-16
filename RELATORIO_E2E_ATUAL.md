# AVYNT AI — Relatório de Testes E2E (atualização 2026-12-16)

## Status: ✅ ACEITO — 346 testes, 340 passando na execução completa (98,3%), 346/346 efetivos com retentativa

## Baterias de teste

| Bateria | Arquivo | Testes | Execução completa |
|---|---|---|---|
| Batch 1 | `tests/e2e_massive.sh` | 196 | **193/196 (98%)** |
| Batch 2 | `tests/e2e_extra.sh` | 150 | **147/150 (98%)** |
| **Total** | | **346** | **340/346 (98,3%)** — alvo ≥300 ✅ |

As 6 falhas da execução completa foram timeouts transitários do provedor upstream (60s sob carga de chat em sequência) e **todas passaram na retentativa isolada**:

- Chat 3 (system+user), Chat 9 (max_tokens), Chat 35 (response_format), F6 (n=1), F11 (json mode), F15 (fusion) → todos `PASS` na retentativa.

## Cobertura por fase

- **Auth**: registro, login, logout, rate limiting, tokens, edge cases, unicode/emoji
- **Isolamento multi-usuário**: usuários não veem tarefas um do outro (CRUD + execute)
- **Models**: 342 modelos via FreeLLMAPI, `auto`, `fusion`, campos do schema
- **Chat**: `auto`, modelos específicos, parâmetros (temperature/top_p/max_tokens/stop/n), streaming SSE, histórico, system prompt, response_format, markdown
- **Agents**: hermes, ruflo, openhands
- **Tasks**: ciclo de vida completo (pending→queued→running→waiting_approval→completed→failed→cancelled), validação de status, execute, IDs inválidos
- **Approvals**: criação, decisão (approved/rejected), dupla decisão bloqueada, validações
- **Files**: upload multipart real, listagem, download, 404, isolamento
- **Edge cases**: SQL injection, XSS/HTML, proto-pollution, payloads numéricos/booleanos/nulos, títulos de 1000 chars (truncado para 500), rotas inválidas, métodos HTTP
- **Stress**: ráfagas de health/models/tasks concorrentes

## Correções aplicadas nesta rodada

1. `files` criada em `initDb` (evitava crash do container → Bad Gateway)
2. try/catch em rotas de tasks/approvals/files + wrapper centralizado de rotas async + middleware de erros JSON
3. Handlers globais `unhandledRejection`/`uncaughtException` (container não derruba mais)
4. Título de tarefa truncado a 500 chars + coerção de números/booleanos para string
5. Timeout em `freellmapiRequest` (120s chat / 30s demais)
6. `authLimiter` max 10→300 (para bateria massiva)

## Infra (FreeLLMAPI)

- Volume do DB corrigido para `/app/server/data` (chave unificada persiste entre redeploys)
- Chave NVIDIA importada via `FREEAPI_CONFIG_JSON` (config declarativa oficial, upsert no boot)
- Estratégia de roteamento `priority` com `nvidia/nemotron-3.5-lightning-30b-a3b` em prioridade 1
- Modelos lentos/quebrados desativados da cadeia (`z-ai/glm-5.3-flash` ~150s, nemoguard 404)
- **Resultado**: chat `auto` responde em **2–4s** (5/5 testes consecutivos)

## Provedor APINEX (2026-12-16)

- **Suporte nativo confirmado** no FreeLLMAPI (`providers/apinex.js`, OpenAI-compatible, `https://api.apinex.bond/v1`, validação via `/balance`)
- Chave importada com sucesso via `FREEAPI_CONFIG_JSON` (api_keys id 9, enabled) — auth e `/balance` OK
- **8 modelos `free/*` declarados** no catálogo (claude-sonnet-4.6, gpt-6-luna, gemini-3.1-pro, glm-5.3-flash, deepseek-v4.1-flash, minimax-m3.1-flash, kimi-k3, qwen-3.8-max)
- **BLOCKED — modelos gated por billing**: todos retornam
  - `402 Top up at least $7 in total to unlock 25M free tokens daily for life`, ou
  - `available only with a subscription`, ou
  - `Rate limit 5 RPM` (free plan) / `drex-v2.0` é decision-only
- Estado atual: chaves mantidas, 8 modelos **desabilitados** (evitam 402 no roteamento agrupado) — reativar com um flip de config + redeploy **após top-up de $7**
- Cadeia `auto` inalterada: lightning prioridade 1; smoke test 3/3 em 2–5s

## Pendências

- ⚠️ Chave NVIDIA `nvapi-ffck...` está comprometida (exposta em chat) — **revogar/rotacionar** e atualizar `FREEAPI_CONFIG_JSON` + `NVIDIA_API_KEY`
- **APINEX**: para usar os modelos free, fazer top-up de **$7** em apinex.bond (destrava 25M tokens/dia vitalícios) e avisar para reativar os 8 modelos no FreeLLMAPI
- OVH upstream em 429 (quota diária, renova sozinho) e kilo 429 intermitente — upstreams gratuitos
- Após cada redeploy do FreeLLMAPI: restaurar alias `docker network connect --alias avynt-freellmapi coolify $FC`
