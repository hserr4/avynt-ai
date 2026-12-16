# ---------------------------------------------------------------------------
# AVYNT AI — frontend (Vite + React) servido via nginx
# Build: node:20-alpine compila o bundle; runtime: nginx serve e faz proxy
# /api e /socket.io para o orquestrador (via FQDN do Traefik, DNS dinâmico).
# ---------------------------------------------------------------------------
FROM node:20-alpine AS build
WORKDIR /app
ARG BUST_CACHE=1
COPY package.json ./
RUN npm install --no-audit --no-fund
COPY . .
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

# Saúde = cadeia completa (nginx -> Traefik -> orquestrador)
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1/api/v1/health > /dev/null 2>&1 || exit 1

CMD ["nginx", "-g", "daemon off;"]
