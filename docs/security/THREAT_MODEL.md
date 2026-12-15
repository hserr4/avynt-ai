# Modelo de Ameaças — AVYNT AI

**Data:** 15/12/2026  
**Auditor:** Sistema autônomo (OpenCode)

---

## 1. Visão Geral

Este documento identifica ameaças potenciais à plataforma AVYNT AI usando a metodologia STRIDE (Spoofing, Tampering, Repudiation, Information Disclosure, Denial of Service, Elevation of Privilege).

---

## 2. Ativos

| Ativo | Descrição | Classificação |
|-------|-----------|---------------|
| Dados de usuários | Emails, nomes, hashes de senha | Confidencial |
| Tokens JWT | Tokens de autenticação de sessão | Confidencial |
| Tarefas | Descrições, status, resultados de tarefas | Interno |
| Arquivos enviados | Documentos, planilhas, apresentações | Confidencial |
| Chaves de API | Chaves de provedores de IA (FreeLLMAPI) | Secreto |
| Banco de dados PostgreSQL | Armazena todos os dados da plataforma | Confidencial |
| Workspace do OpenHands | Diretório de execução de agentes | Interno |

---

## 3. Matriz de Ameaças (STRIDE)

### 3.1. Spoofing (Falsificação de Identidade)

| Ameaça | Alvo | Descrição | Mitigação |
|--------|------|-----------|-----------|
| Roubo de token JWT | Usuários | Atacante intercepta token JWT e se passa por usuário | HTTPS, expiração de 7 dias, logout implementado |
| Credenciais válidas comprometidas | Usuários | Atacante usa senha vazada ou adivinhada | bcrypt com fator 10, rate limiting em login |
| Personificação de administrador | Admin | Usuário comum tenta acessar rotas de admin | Middleware verifica role 'admin' |

### 3.2. Tampering (Violação de Integridade)

| Ameaça | Alvo | Descrição | Mitigação |
|--------|------|-----------|-----------|
| Modificação de tarefas | Banco de dados | Atacante altera status ou resultado de tarefas | Controle de acesso por usuário (user_id) |
| Alteração de arquivos | Storage | Atacante modifica arquivos enviados por outros | Controle de acesso por user_id |
| Manipulação de dados da tarefa | API | Atacante envia dados maliciosos via API | Validação de entrada (básica), Joi instalado mas não usado |

### 3.3. Repudiation (Negação de Ação)

| Ameaça | Alvo | Descrição | Mitigação |
|--------|------|-----------|-----------|
| Negação de criação de tarefa | Audit log | Usuário nega ter criado uma tarefa | Log de auditoria com user_id e timestamp |
| Negação de aprovação | Audit log | Aprovador nega ter aprovado/rejeitado | Log de auditoria com decisões de aprovação |

### 3.4. Information Disclosure (Vazamento de Informação)

| Ameaça | Alvo | Descrição | Mitigação |
|--------|------|-----------|-----------|
| Exposição de arquivos | Storage | Usuário acessa arquivo de outro usuário | Controle de acesso por user_id |
| Vazamento de chaves de API | Variáveis de ambiente | Chaves de provedores expostas no repositório | Variáveis protegidas no Coolify, .env.example sem segredos |
| Vazamento de dados via API | API | Respostas da API contêm dados sensíveis | Controle de acesso, campos filtrados |
| Logs contêm dados sensíveis | Logs | Logs da aplicação podem conter dados de usuários | Logs não incluem senhas ou tokens |

### 3.5. Denial of Service (Negação de Serviço)

| Ameaça | Alvo | Descrição | Mitigação |
|--------|------|-----------|-----------|
| Exaustão de recursos da API | Orchestrator | Muitas requisições simultâneas | Rate limiting (100 req/15min para API, 10 req/15min para auth) |
| Exaustão de banco de dados | PostgreSQL | Muitas consultas simultâneas | Pool de conexões PostgreSQL |
| Upload de arquivos grandes | Storage | Usuário envia arquivos muito grandes | Limite de 10 MB por arquivo |
| Exaustão de memória do OpenHands | OpenHands | Agentes consomem muita memória | Limites de container no Coolify |

### 3.6. Elevation of Privilege (Elevação de Privilégio)

| Ameaça | Alvo | Descrição | Mitigação |
|--------|------|-----------|-----------|
| Usuário comum acessa rotas de admin | API | Usuário tenta acessar `/api/v1/users` ou `/api/v1/audit` | Middleware verifica `role === 'admin'` |
| Acesso a tarefas de outro usuário | API | Usuário acessa tarefa de outro usuário via ID | Verificação `user_id === req.user.id` ou `role === 'admin'` |
| Execução de código privilegiado | OpenHands | Agente executa comandos no host | Workspace isolado, sem Docker socket, sem acesso ao host |

---

## 4. Fluxos de Dados e Pontos Críticos

```
Usuário → Frontend → Orchestrator API → PostgreSQL
                                     ↓
                              FreeLLMAPI → Provedores de IA
                              Hermes → Memória persistente
                              RuFlo → Orquestração
                              OpenHands → Execução técnica
```

### 4.1. Pontos Críticos

| Ponto | Risco | Controle |
|-------|-------|----------|
| Autenticação (login) | Roubo de credenciais | HTTPS, bcrypt, rate limiting |
| Transmissão de token JWT | Intercepção de token | HTTPS, expiração curta (7 dias) |
| Consultas ao banco | Injeção SQL | Queries parametrizadas (pg) |
| Upload de arquivos | Arquivo malicioso | Filtro de tipos MIME, limite de 10 MB |
| Chamadas para FreeLLMAPI | Vazamento de dados de prompt | HTTPS, autenticação por chave de API |
| Execução via OpenHands | Comprometimento do host | Workspace isolado, sem Docker socket |

---

## 5. Recomendações de Mitigação

### Prioridade Alta
1. Implementar HTTPS obrigatório (TLS 1.2+) em todas as comunicações
2. Implementar validação de entrada com Joi em todas as rotas
3. Adicionar sanitização de entrada para prevenir XSS
4. Configurar rotação de chaves JWT e segredos
5. Implementar política de retenção de logs de auditoria

### Prioridade Média
1. Adicionar autenticação de dois fatores (2FA)
2. Implementar recuperação de senha por email
3. Adicionar Content Security Policy (CSP) no frontend
4. Implementar scanner de vulnerabilidades nas imagens de container
5. Executar OpenHands como usuário não-root no container

### Prioridade Baixa
1. Implementar WAF (Web Application Firewall)
2. Adicionar SIEM para centralização de logs
3. Implementar monitoramento de segurança em tempo real
4. Realizar teste de penetração externo
5. Implementar execução de OpenHands em sandbox dedicado (gVisor/Kata)

---

## 6. Conclusão

A plataforma AVYNT AI possui controles de segurança adequados para um MVP. As principais ameaças estão relacionadas à exposição de credenciais, injeção de dados maliciosos e execução de código não confiável via OpenHands. As mitigações propostas devem ser implementadas antes do lançamento em produção.