# API do AVYNT Orchestrator

Base URL: `http://avynt-orchestrator:3000/api/v1`

## Autenticação

| Método | Endpoint | Descrição |
|---|---|---|
| POST | `/auth/register` | Registrar usuário |
| POST | `/auth/login` | Autenticar e obter JWT |

Header autorização: `Authorization: Bearer <token>`

## Tarefas

| Método | Endpoint | Descrição |
|---|---|---|
| POST | `/tasks` | Criar tarefa |
| GET | `/tasks` | Listar tarefas |
| GET | `/tasks/:id` | Detalhar tarefa |
| PATCH | `/tasks/:id/status` | Atualizar status |
| POST | `/tasks/:id/execute` | Enfileirar execução |

Status válidos: `pending`, `queued`, `running`, `waiting_approval`, `completed`, `failed`, `cancelled`

## Modelos (via FreeLLMAPI)

| Método | Endpoint | Descrição |
|---|---|---|
| GET | `/models` | Listar modelos |
| POST | `/chat/completions` | Completion de chat |

## Aprovações

| Método | Endpoint | Descrição |
|---|---|---|
| POST | `/approvals` | Solicitar aprovação |
| POST | `/approvals/:id/decide` | Decidir (approved/rejected) |

## Auditoria

| Método | Endpoint | Descrição |
|---|---|---|
| GET | `/audit` | Logs de auditoria (admin) |

## Healthcheck

| Método | Endpoint | Descrição |
|---|---|---|
| GET | `/health` | Status do serviço |
