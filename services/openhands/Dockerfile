FROM docker.io/openhands/agent-server:latest

ENV OH_SESSION_API_KEYS_0=${OH_SESSION_API_KEYS_0}
ENV OH_SECRET_KEY=${OH_SECRET_KEY}
ENV OH_WORKSPACE_DIR=/workspace

VOLUME ["/workspace"]

EXPOSE 8000

HEALTHCHECK --interval=15s --timeout=10s --retries=5 \
  CMD wget --spider -q http://localhost:8000/health || exit 1

RUN apk add --no-cache wget

CMD ["python", "-m", "openhands.agent_server", "--host", "0.0.0.0", "--port", "8000"]
