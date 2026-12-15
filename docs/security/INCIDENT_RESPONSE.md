# Procedimento de Resposta a Incidentes — AVYNT AI

**Data:** 15/12/2026  
**Auditor:** Sistema autônomo (OpenCode)

---

## 1. Objetivo

Este documento estabelece o procedimento para detecção, resposta, contenção, erradicação e recuperação de incidentes de segurança na plataforma AVYNT AI.

---

## 2. Definição de Incidente

Um incidente de segurança é qualquer evento que comprometa ou possa comprometer a confidencialidade, integridade ou disponibilidade dos dados ou serviços do AVYNT AI.

Exemplos:
- Acesso não autorizado a contas de usuário
- Vazamento de credenciais ou chaves de API
- Injeção de código malicioso
- Negação de serviço (DoS)
- Vazamento de dados de usuários
- Comprometimento de containers ou serviços

---

## 3. Níveis de Severidade

| Nível | Critérios | Tempo de Resposta |
|-------|-----------|-----------------|
| Crítico | Vazamento de dados de usuários, comprometimento de chaves de API, acesso não autorizado ao banco de dados | 1 hora |
| Alto | Falha de autenticação, upload de arquivo malicioso, elevação de privilégio | 4 horas |
| Médio | Vulnerabilidade sem exploração conhecida, falha de controle de acesso parcial | 24 horas |
| Baixo | Melhoria de segurança, configuração incorreta sem impacto | 72 horas |

---

## 4. Papéis e Responsabilidades

| Papel | Responsabilidades |
|-------|-----------------|
| Responsável por Segurança (Security Lead) | Coordena resposta, toma decisões, comunica stakeholders |
| Desenvolvedor | Implementa correções, revisa código, testa patches |
| DevOps | Reinicia serviços, restaura backups, monitora infraestrutura |
| Administrador do Coolify | Gerencia serviços, variáveis de ambiente, implantações |

---

## 5. Fluxo de Resposta a Incidentes

### 5.1. Detecção

| Fonte | Método |
|-------|--------|
| Logs de auditoria | Revisão regular da tabela `audit_log` |
| Logs do Coolify | Monitoramento de status dos serviços |
| Relatórios de usuários | Canal de contato para relatar suspeitas |
| Monitoramento automático | Health checks, alertas de desempenho |

### 5.2. Contenção

| Ação | Descrição | Responsável |
|------|-----------|-------------|
| Isolar conta afetada | Desabilitar conta de usuário suspeita | Administrador |
| Revogar tokens | Remover sessões ativas, forçar novo login | Desenvolvedor |
| Bloquear IP | Bloquear IP de origem no Coolify/Traefik | DevOps |
| Parar serviço afetado | Reiniciar ou parar serviço comprometido | DevOps |

### 5.3. Eradicação

| Ação | Descrição | Responsável |
|------|-----------|-------------|
| Remover código malicioso | Reverter alterações, aplicar patches | Desenvolvedor |
| Rotacionar credenciais | Alterar senhas, chaves de API, segredos | Administrador |
| Atualizar dependências | Aplicar patches de segurança | Desenvolvedor |
| Corrigir vulnerabilidades | Implementar correções de segurança | Desenvolvedor |

### 5.4. Recuperação

| Ação | Descrição | Responsável |
|------|-----------|-------------|
| Restaurar serviços | Reimplantar serviços via Coolify | DevOps |
| Restaurar banco de dados | Restaurar backup se necessário | DevOps |
| Validar integridade | Verificar dados e serviços | Desenvolvedor |
| Monitorar pós-incidente | Acompanhar comportamento após recuperação | Responsável por Segurança |

### 5.5. Pós-incidente

| Ação | Descrição | Responsável |
|------|-----------|-------------|
| Relatório de incidente | Documentar o que aconteceu, como, quando | Responsável por Segurança |
| Lições aprendidas | Identificar falhas e melhorias | Todos |
| Atualizar documentação | Atualizar políticas e procedimentos | Responsável por Segurança |
| Treinamento | Treinar equipe sobre novas práticas | Responsável por Segurança |

---

## 6. Contatos de Emergência

| Papel | Contato | Disponibilidade |
|-------|---------|-----------------|
| Responsável por Segurança | security@avynt.ai | 24/7 |
| Administrador do Coolify | devops@avynt.ai | Horário comercial |
| Desenvolvedor | dev@avynt.ai | Horário comercial |

---

## 7. Procedimentos Específicos

### 7.1. Vazamento de Credenciais

1. Identificar qual credencial foi exposta
2. Rotacionar imediatamente a credencial exposta
3. Revogar todas as sessões ativas
4. Notificar usuários afetados se dados pessoais estiverem envolvidos
5. Revisar logs de auditoria para identificar acessos não autorizados
6. Documentar o incidente

### 7.2. Acesso Não Autorizado ao Banco de Dados

1. Isolar o banco de dados (remover acesso de rede)
2. Rotacionar credenciais do banco de dados
3. Revisar logs de acesso para identificar dados acessados
4. Restaurar backup se dados foram alterados ou excluídos
5. Notificar autoridades de proteção de dados se aplicável (LGPD)

### 7.3. Upload de Arquivo Malicioso

1. Isolar o arquivo enviado
2. Remover o arquivo do storage
3. Identificar o usuário que enviou o arquivo
4. Verificar se outros usuários acessaram o arquivo
5. Revisar e atualizar filtros de tipos MIME

### 7.4. Comprometimento do OpenHands

1. Isolar o container do OpenHands
2. Revogar todas as chaves de API do OpenHands
3. Revisar logs de execução de agentes
4. Verificar se arquivos do workspace foram modificados
5. Reiniciar o OpenHands com imagem limpa

---

## 8. Comunicação

| Situação | Quem | Como | Quando |
|----------|------|------|--------|
| Usuários afetados | Email | Notificação individual | Dentro de 24h após confirmação |
| Equipe interna | Slack/Email | Canal dedicado | Imediato após detecção |
| Autoridades (se LGPD) | Ofício formal | Canal oficial | Dentro do prazo legal |
| Público (se necessário) | Comunicado oficial | Site/Email | Após avaliação jurídica |

---

## 9. Backup e Recuperação

### 9.1. Backup do Banco de Dados

- Backup diário automático do PostgreSQL
- Retenção de 7 dias
- Teste de restauração mensal

### 9.2. Backup de Arquivos

- Backup diário dos volumes Docker
- Retenção de 7 dias
- Testes de restauração trimestrais

### 9.3. Procedimento de Restauração

1. Identificar o ponto de recuperação
2. Parar serviços afetados
3. Restaurar backup do banco de dados
4. Restaurar arquivos de storage
5. Reiniciar serviços
6. Validar integridade dos dados

---

## 10. Checklist de Resposta

- [ ] Incidente detectado e classificado por severidade
- [ ] Responsável por Segurança notificado
- <|reserved_203001|>Contenção implementada (isolamento, revogação de tokens)
- [ ] Causa raiz identificada
- [ ] Erradicação concluída (correções aplicadas)
- [ ] Serviços recuperados e validados
- [ ] Relatório de incidente documentado
- [ ] Lições aprendidas registradas
- [ ] Documentação atualizada