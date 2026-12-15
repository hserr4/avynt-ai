# Implantação AVYNT AI via Coolify

## Pré-requisitos
- Repositório GitHub privado: `hserr4/avynt-ai`
- Coolify acessível em `163.176.48.72:8000`
- Token da API do Coolify configurado

## Passos de implantação

1. **Criar projeto "AVYNT AI" no Coolify** (via API oficial)
2. **Conectar repositório GitHub** (integração oficial ou webhook)
3. **Configurar branch de produção**: `main`
4. **Habilitar Deploy on Push (webhook)**
5. **Criar serviços** (por ordem de dependência):
   - `avynt-postgres` (PostgreSQL 16)
   - `avynt-freellmapi` (FreeLLMAPI)
   - `avynt-hermes` (Hermes)
   - `avynt-ruflo` (RuFlo)
   - `avynt-openhand` (OpenHands)
   - `avynt-orchestrator` (Orchestrator API)
6. **Configurar variáveis protegidas** no Coolify (segredos)
7. **Configurar volumes** (persistência exclusiva do AVYNT AI)
8. **Configurar healthchecks** em cada serviço
9. **Fazer push de teste** para validar deploy automático

## Ordem de dependência

PostgreSQL → FreeLLMAPI → Hermes → RuFlo → OpenHands → Orchestrator API

## Segurança
- Nenhum segredo versionado no GitHub
- Variáveis protegidas gerenciadas pelo Coolify
- Apenas o Orchestrator API exposto externamente
- Serviços internos na rede privada `avynt-net`
