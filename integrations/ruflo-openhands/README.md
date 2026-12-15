# Adaptador: RuFlo → OpenHands

Status: **Adaptador próprio necessário** (não há integração nativa documentada entre RuFlo e OpenHands)

## Estratégia
O adaptador chama a API REST do OpenHands Agent Server (`/api/*`) a partir do RuFlo, usando:
- `POST /api/conversations` — criar sessão
- `POST /api/conversations/{id}/messages` — enviar instruções
- WebSocket `/api/events` — acompanhar execução em tempo real
- `GET /api/files` — recuperar arquivos gerados

## Contrato
Entrada: instrução em linguagem natural + workspace de destino
Saída: arquivos criados/editados + resultado da execução
