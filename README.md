# AVYNT AI

Plataforma corporativa de inteligência artificial — ambiente de trabalho inteligente para funcionários, construído com orquestração multiagente via Coolify.

## Visão geral

O AVYNT AI permite que usuários solicitem tarefas em linguagem natural e que agentes especializados as executem:

- Criar, editar e analisar planilhas Excel
- Criar documentos profissionais e apresentações
- Desenvolver aplicações web e sistemas internos
- Escrever, revisar e executar scripts
- Analisar arquivos e conjuntos de dados
- Pesquisar informações e produzir relatórios
- Automatizar processos administrativos

## Arquitetura

| Componente | Função |
|---|---|
| AVYNT Orchestrator API | Backend central: autenticação, usuários, tarefas, aprovações, adaptadores |
| FreeLLMAPI | Gateway unificado de modelos IA (OpenAI-compatible) |
| Hermes | Agente persistente com memória, skills e contexto |
| RuFlo | Orquestrador multiagente, swarms e delegação de tarefas |
| OpenHands Agent Server | Motor de execução técnica em workspace isolado |

## Estrutura do monorepo

```
apps/              Aplicações (Orchestrator API, futura interface web)
services/          Serviços de infraestrutura (FreeLLMAPI, Hermes, RuFlo, OpenHands)
integrations/      Adaptadores entre componentes
libs/              Bibliotecas compartilhadas (tipos, config)
infra/             Docker Compose, volumes, redes
tests/             Testes de integração e E2E
docs/              Documentação de arquitetura, API, deploy, segurança
```

## Implantação

O AVYNT AI é implantado exclusivamente via Coolify, com código fonte no GitHub como fonte única da verdade.

1. Push para a branch `main` dispara o webhook do Coolify
2. O Coolify constrói e implanta os serviços afetados
3. Healthchecks validam o resultado

Nenhum deploy é feito diretamente na infraestrutura pelo OpenCode.

## Segurança

- Nenhum segredo é versionado no repositório
- Variáveis sensíveis são gerenciadas pelo Coolify (variáveis protegidas)
- Serviços internos não são expostos externamente
- Apenas o Orchestrator API é o ponto de entrada externo

## Licença

Proprietário — AVYNT AI
