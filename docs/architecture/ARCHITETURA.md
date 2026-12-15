# Arquitetura AVYNT AI

## Princípios
- GitHub como fonte única da verdade
- Deploy automático pelo Coolify via webhook (push para `main`)
- Acesso à infraestrutura exclusivamente pelo Coolify (API oficial / interface web)
- Projeto isolado `AVYNT AI`, sem alterar projetos existentes

## Componentes

| Componente | Responsabilidade | Endpoint principal |
|---|---|---|
| AVYNT Orchestrator API | Autenticação, usuários, tarefas, aprovações, adaptadores | `:3000` |
| FreeLLMAPI | Gateway de modelos IA (OpenAI-compatible) | `:3001/v1` |
| Hermes | Memória persistente, skills, contexto | (interno) |
| RuFlo | Orquestração multiagente, swarms | (interno) |
| OpenHands Agent Server | Execução técnica em workspace isolado | `:8000` |

## Fluxo de uma tarefa

1. Usuário envia solicitação via API do Orchestrator
2. Backend autentica e verifica permissões
3. Tarefa registrada com status `pending`
4. Contexto recuperado (Hermes)
5. RuFlo avalia delegação
6. OpenHands executa tarefas técnicas (arquivos, código)
7. FreeLLMAPI fornece acesso aos modelos
8. Resultado registrado no backend
9. Usuário recebe resultado; aprovação humana quando aplicável

## Rede
Todos os serviços na rede privada `avynt-net` do Coolify. Apenas `avynt-orchestrator` exposto externamente (domínio a configurar).

## Persistência (volumes exclusivos)
- `avynt-orchestrator-db` — PostgreSQL (usuários, tarefas, auditoria)
- `avynt-freellmapi-db` — SQLite (chaves encriptadas)
- `avynt-hermes-memory` — memória/skills do Hermes
- `avynt-ruflo-memory` — AgentDB do RuFlo
- `avynt-openhand-workspace` — workspace do OpenHands
