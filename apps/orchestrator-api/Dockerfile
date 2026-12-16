FROM node:20-alpine

WORKDIR /app

COPY package.json ./
RUN apk add --no-cache wget && npm install --production

COPY src ./src
COPY docs ./docs

# Cria diretório de uploads com permissão para usuário node
RUN mkdir -p /app/uploads && chown node:node /app/uploads

ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

USER node

HEALTHCHECK --interval=15s --timeout=10s --retries=5 \
  CMD wget --spider -q http://localhost:3000/health || exit 1

CMD ["node", "src/index.js"]
