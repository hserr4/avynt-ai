# Segurança AVYNT AI

## Regras
- Nenhum segredo (API keys, senhas, tokens, chaves privadas) no repositório
- `.env.example` contém apenas nomes de variáveis, sem valores
- Segredos gerenciados exclusivamente pelo Coolify (variáveis protegidas)
- Serviços internos não expostos externamente
- Apenas o Orchestrator API é ponto de entrada externo

## Controle de acesso
- Autenticação via JWT (Orchestrator API)
- Autorização baseada em papel (user/admin)
- Isolamento de dados por usuário
- Aprovação humana para ações sensíveis

## Isolamento de execução
- OpenHands executa em workspace isolado
- Sem acesso direto ao host, Docker Engine ou Docker Socket
- Agentes não alteram serviços do Coolify ou projetos existentes

## Auditoria
- Log de todas as ações (tabela `audit_log`)
- Registro de cadastro, login, criação/atualização de tarefas, aprovações
