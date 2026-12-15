FROM python:3.12-slim

RUN apt-get update && apt-get install -y --no-install-recommends wget curl && rm -rf /var/lib/apt/lists/*

WORKDIR /app

RUN pip install --no-cache-dir openhands-agent-server openhands-sdk openhands-tools openhands-workspace

ENV OH_SESSION_API_KEYS_0=${OH_SESSION_API_KEYS_0}
ENV OH_SECRET_KEY=${OH_SECRET_KEY}
ENV OH_WORKSPACE_DIR=/workspace
ENV LLM_MODEL=gpt-3.5-turbo
ENV LLM_API_KEY=${OPENAI_API_KEY}

VOLUME ["/workspace"]

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=10s --retries=3 \
  CMD curl -sf http://localhost:8000/health || exit 1

CMD ["python", "-m", "openhands.agent_server", "--host", "0.0.0.0", "--port", "8000"]
