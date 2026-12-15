# Auditoria Inicial — AVYNT AI

**Data:** 15/12/2026  
**Auditor:** Sistema autônomo (OpenCode)  
**Escopo:** Repositório GitHub `hserr4/avynt-ai` + Projeto Coolify "AVYNT AI"

---

## 1. Resumo Executivo

O projeto AVYNT AI possui uma estrutura inicial de monorepo com 4 de 6 serviços implantados e saudáveis no Coolify. O componente OpenHands está com falha de implantação. Não há frontend de usuário. Não há testes automatizados executados. Não há documentação de segurança completa. O repositório está temporariamente público.

## 2. Inventário de Arquivos no Repositório

| Caminho | Tipo | Status |
|---------|------|--------|
| `apps/orchestrator-api/Dockerfile` | Código | ✅ Presente |
| `apps/orchestrator-api/package.json` | Código | ✅ Presente |
| `apps/orchestrator-api/src/index.js` | Código | ✅ Presente (funcional) |
| `docker-compose.yml` | Config | ✅ Presente (6 serviços) |
| `.env.example` | Config | ✅ Presente (sem segredos) |
| `.gitignore` | Config | ✅ Presente |
| `README.md` | Doc | ✅ Presente |
| `FINAL_STATUS.md` | Doc | ✅ Presente |
| `docs/api/API.md` | Doc | ✅ Presente |
| `docs/architecture/ARCHITETURA.md` | Doc | ✅ Presente |
| `docs/deployment/DEPLOY.md` | Doc | ✅ Presente |
| `docs/security/SEGURANCA.md` | Doc | ✅ Presente (básico) |
| `services/hermes/Dockerfile` | Código | ✅ Presente |
| `services/hermes/README.md` | Doc | ✅ Presente |
| `services/ruflo/Dockerfile` | Código | ✅ Presente |
| `services/ruflo/README.md` | Doc | ✅ Presente |
| `services/openhands/Dockerfile` | Código | ⚠️ Falhando (imagem não encontrada) |
| `services/openhands/README.md` | Doc | ✅ Presente |
| `integrations/orchestrator-freellmapi/README.md` | Doc | ✅ Presente |
| `integrations/orchestrator-hermes/README.md` | Doc | ✅ Presente |
| `integrations/orchestrator-openhands/README.md` | Doc | ✅ Presente |
| `integrations/ruflo-openhands/README.md` | Doc | ✅ Presente |
| `infra/volumes/README.md` | Doc | ✅ Presente |
| `infra/networks/README.md` | Doc | ✅ Presente |
| `tests/integration/README.md` | Doc | ✅ Presente (apenas plano) |
| `tests/e2e/README.md` | Doc | ✅ Presente (apenas plano) |
| `docs/audit/INITIAL_AUDIT.md` | Doc | ❌ Ausente (este documento) |
| `frontend/` | Código | ❌ Ausente |
| Testes automatizados | Código | ❌ Ausente |

## 3. Estado dos Serviços no Coolify

| Serviço | UUID | Status | Container | FQDN |
|---------|------|--------|-----------|------|
| avynt-orchestrator | a0drpectl5rgmeafml2dpz9j | running:healthy | Sim | http://a0drpectl5rgmeafml2dpz9j.163.176.48.72.sslip.io |
| avynt-freellmapi | jo3qutz5fcqbjx6vugkpdmd4 | running:healthy | Sim | (interno) |
| avynt-hermes | srpiw22ebxuq3qecunrnhogt | running:healthy | Sim | http://srpiw22ebxuq3qecunrnhogt.163.176.48.72.sslip.io |
| avynt-ruflo | 6zr3ab78gp41sunn5fdmmi4r | running:healthy | Sim | http://6zr3ab78gp41sunn5fdmmi4r.163.176.48.72.sslip.io |
| avynt-openhand | r1df4yah1b2ewhniztfdkvk5 | exited:unhealthy | Não | http://r1df4yah1b2ewhniztfdkvk5.163.176.48.72.sslip.io |
| avynt-postgres | veu1tizbmk3z9euz9vlgelyp | running | Sim | (interno) |

**Nota:** O serviço OpenHands falha porque a imagem `docker.io/openhands/agent-server:latest` não existe no Docker Hub. O pacote pip `openhands-agent-server` requer Python 3.12+ e foi instalado com sucesso no build, mas o container não mantém o healthcheck.

## 4. Problemas Identificados

### 4.1. Crítico

| # | Problema | Impacto | Solução |
|---|----------|---------|---------|
| 1 | OpenHands não implanta | Motor de execução técnica indisponível | Substituir imagem Docker inválida por build via Dockerfile com Python 3.12 + pip install |
| 2 | Sem frontend de usuário | Usuários não podem interagir com a plataforma | Desenvolver frontend completo (React/Next.js) |
| 3 | Sem testes automatizados | Não há validação de funcionalidades | Criar e executar testes unitários, de integração e E2E |
| 4 | Sem documentação de segurança completa | Não há modelo de ameaças nem plano de resposta | Criar docs/security/SECURITY_AUDIT.md, THREAT_MODEL.md, INCIDENT_RESPONSE.md |
| 5 | Repositório temporariamente público | Segredos podem ter sido expostos | Tornar privado novamente, verificar histórico |
| 6 | Deploy automático não validado | Não há certeza de que webhook funciona | Executar push de teste e validar |

### 4.2. Médio

| # | Problema | Impacto | Solução |
|---|----------|---------|---------|
| 7 | OpenAPI documentation ausente | API não documentada para consumidores | Implementar Swagger/OpenAPI no Orchestrator |
| 8 | Rate limiting ausente | API vulnerável a abusos | Implementar rate limiting no Orchestrator |
| 9 | Logout não implementado | Sessões não podem ser encerradas pelo cliente | Adicionar endpoint /auth/logout |
| 10 | Upload/download de arquivos não implementado | Funcionalidade de artefatos limitada | Adicionar endpoints de arquivos |
| 11 | Streaming de chat não implementado | UX degradada em conversas | Implementar streaming SSE/WebSocket |
| 12 | Sem monitoramento/observabilidade | Não há visibilidade de falhas | Adicionar health checks detalhados e métricas |

### 4.3. Baixo

| # | Problema | Impacto | Solução |
|---|----------|---------|---------|
| 13 | Diagrama de arquitetura em texto | Difícil de visualizar | Criar diagrama Mermaid |
| 14 | README incompleto | Documentação insuficiente | Atualizar com instruções de uso |

## 5. Código do Orchestrator API — Análise

### Funcionando corretamente:
- Autenticação (register, login com JWT)
- CRUD de usuários (admin)
- CRUD de tarefas com status
- Sistema de aprovações
- Log de auditoria
- Health check
- Proxy para FreeLLMAPI (/models, /chat/completions)
- Banco de dados PostgreSQL com migrações automáticas

### Faltando ou incompleto:
- Logout (invalidação de token)
- Rate limiting
- Documentação OpenAPI/Swagger
- Upload/download de arquivos
- Streaming de respostas
- Integração real com Hermes, RuFlo, OpenHands (apenas stubs)
- Endpoints de agentes com execução real
- Validação de entrada com Joi (instalada mas não usada)

## 6. Dockerfiles — Análise

| Serviço | Imagem Base | Status | Problema |
|---------|-------------|--------|----------|
| avynt-postgres | postgres:16-alpine | ✅ saudável | Nenhum |
| avynt-freellmapi | ghcr.io/tashfeenahmed/freellmapi:latest | ✅ saudável | Nenhum |
| avynt-hermes | node:20-alpine + npm install | ✅ saudável | Nenhum |
| avynt-ruflo | node:20-alpine + npm install | ✅ saudável | Nenhum |
| avynt-orchestrator | node:20-alpine + npm install | ✅ saudável | Nenhum |
| avynt-openhand | docker.io/openhands/agent-server:latest | ❌ falhando | Imagem não existe no Docker Hub |

## 7. Segurança — Avaliação Rápida

- ✅ JWT para autenticação
- ✅ bcrypt para senhas
- ✅ Helmet para headers de segurança
- ✅ CORS configurado
- ✅ `.env.example` sem segredos
- ❌ Sem rate limiting
- ❌ Sem logout/invalidação de token
- ❌ Sem HTTPS (depende do Coolify/Traefik)
- ❌ Sem validação de entrada com Joi (instalada mas não usada)
- ❌ Sem proteção contra upload malicioso
- ❌ Sem logs de segurança detalhados

## 8. Plano de Ação

### Fase 1: Correções Críticas (Imediato)
- [ ] Corrigir OpenHands Dockerfile (Python 3.12 + pip install)
- [ ] Tornar repositório GitHub privado
- [ ] Validar deploy automático com push de teste

### Fase 2: Desenvolvimento (Esta semana)
- [ ] Desenvolver frontend completo (React)
- [ ] Implementar logout, rate limiting, OpenAPI docs
- [ ] Implementar upload/download de arquivos
- [ ] Integrar OpenHands, Hermes, RuFlo com o Orchestrator

### Fase 3: Testes e Validação
- [ ] Testes unitários e de integração
- [ ] Teste de planilha XLSX real
- [ ] Teste de aplicação web real
- [ ] Teste de deploy automático via push

### Fase 4: Segurança e Documentação
- [ ] docs/security/SECURITY_AUDIT.md
- [ ] docs/security/THREAT_MODEL.md
- [ ] docs/security/INCIDENT_RESPONSE.md
- [ ] Diagrama de arquitetura (Mermaid)
- [ ] Relatório final

---

**Próximo passo:** Corrigir o OpenHands Dockerfile e iniciar o desenvolvimento do frontend.