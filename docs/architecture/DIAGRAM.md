# Diagrama de Arquitetura — AVYNT AI

```mermaid
graph TB
    %% Usuário
    U[Usuário] -->|HTTPS| F[Frontend AVYNT AI]
    
    %% Frontend
    F -->|API REST| OA[AVYNT Orchestrator API]
    
    %% Orchestrator API
    OA -->|SQL| PG[(PostgreSQL)]
    OA -->|HTTP| FL[FreeLLMAPI]
    OA -->|HTTP| HE[Hermes]
    OA -->|HTTP| RU[RuFlo]
    OA -->|HTTP| OH[OpenHands Agent Server]
    
    %% FreeLLMAPI
    FL -->|HTTP| PM[Provedores de Modelos IA]
    
    %% Infraestrutura
    subgraph Coolify / OCI
        OA
        PG
        FL
        HE
        RU
        OH
    end
    
    %% Provedores externos
    subgraph Provedores Externos
        PM
    end
    
    %% Usuário externo
    subgraph Cliente
        U
        F
    end

    %% Estilos
    classDef infra fill:#e1f5fe,stroke:#01579b,stroke-width:2px
    classDef external fill:#fff3e0,stroke:#e65100,stroke-width:2px
    classDef client fill:#f3e5f5,stroke:#4a148c,stroke-width:2px
    
    class OA,PG,FL,HE,RU,OH infra
    class PM external
    class U,F client
    
    %% Legenda
    linkStyle default stroke-width:2px,fill:none,stroke:#333
```

---

## Descrição dos Componentes

### Camada de Cliente
- **Usuário**: Interage com a plataforma através do navegador
- **Frontend AVYNT AI**: Interface React com autenticação, dashboard, chat, tarefas, agentes, modelos, arquivos e administração

### Camada de Aplicação (Coolify)
- **AVYNT Orchestrator API**: Backend central (Node.js/Express + PostgreSQL) responsável por autenticação, tarefas, aprovações, auditoria e coordenação de serviços
- **PostgreSQL**: Banco de dados principal para usuários, sessões, tarefas, aprovações, auditoria e arquivos
- **FreeLLMAPI**: Gateway de modelos de IA com suporte a múltiplos provedores (Google, Groq, OpenRouter, etc.)
- **Hermes**: Agente persistente com memória, skills e contexto
- **RuFlo**: Orquestrador multiagente para delegação de tarefas e swarms
- **OpenHands Agent Server**: Motor de execução técnica para criação/edição de arquivos, código, planilhas e scripts

### Camada Externa
- **Provedores de Modelos IA**: Google Gemini, Groq, OpenRouter, e outros provedores compatíveis com OpenAI-compatible API

---

## Fluxo de Dados

1. Usuário acessa o Frontend através de HTTPS
2. Frontend chama a API do Orchestrator
3. Orchestrator autentica o usuário e verifica permissões
4. Dependendo da tarefa, o Orchestrator chama:
   - FreeLLMAPI para geração de texto/código
   - Hermes para memória e contexto
   - RuFlo para orquestração de agentes
   - OpenHands para execução técnica (arquivos, código, planilhas)
5. Resultados são armazenados no PostgreSQL e retornados ao usuário

---

## Segurança de Rede

- Todos os serviços internos estão na rede privada `avynt-net` do Coolify
- Apenas o Orchestrator API é exposto externamente via Traefik
- Bancos de dados e serviços internos não são expostos diretamente
- Variáveis de ambiente sensíveis são armazenadas como variáveis protegidas no Coolify
- Nenhum segredo é versionado no repositório GitHub

---

## Volumes de Persistência

| Volume | Serviço | Descrição |
|--------|---------|-----------|
| avynt-orchestrator-db | PostgreSQL | Dados do banco principal |
| avynt-freellmapi-db | FreeLLMAPI | Banco SQLite e chaves encriptadas |
| avynt-hermes-memory | Hermes | Memória persistente e skills |
| avynt-ruflo-memory | RuFlo | AgentDB e dados de orquestração |
| avynt-openhand-workspace | OpenHands | Workspace isolado para execução de tarefas |