FROM node:20-alpine

WORKDIR /app

# Instala Git e depois o RuFlo
RUN apk add --no-cache git && npm install -g ruflo@latest

# Variáveis de configuração do modelo
ENV RUFLO_MODEL_PROVIDER=freellmapi
ENV RUFLO_LLM_BASE_URL=http://avynt-freellmapi:3001/v1

# Diretório de memória persistente
ENV RUFLO_MEMORY_DIR=/data/ruflo

# Volume para persistência (AgentDB + HNSW)
VOLUME ["/data/ruflo"]

EXPOSE 3000

USER node

# Inicializa o MCP server do RuFlo e mantém o container ativo
CMD sh -c "mkdir -p /data/ruflo; npx ruflo mcp start & while true; do sleep 60; done"

HEALTHCHECK --interval=30s --timeout=10s --retries=5 \
  CMD sh -c "test -d /data/ruflo || exit 1"
