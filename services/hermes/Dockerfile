FROM node:20-alpine

WORKDIR /app

# Instala Git (necessário pelo hermes-agent) e depois o Hermes Agent
RUN apk add --no-cache git && npm install -g hermes-agent@latest

# Define o diretório de memória persistente
ENV HERMES_HOME=/data/hermes
ENV OPENAI_BASE_URL=http://avynt-freellmapi:3001/v1

# Porta para healthcheck (se houver API server)
EXPOSE 3000

USER node

# Volume para persistência de memória/skills
VOLUME ["/data/hermes"]

# Comando de inicialização - setup e keep-alive para healthcheck
CMD sh -c "hermes setup --portal 2>/dev/null || true; while true; do sleep 60; done"

HEALTHCHECK --interval=30s --timeout=10s --retries=5 \
  CMD sh -c "test -d /data/hermes || exit 1"
