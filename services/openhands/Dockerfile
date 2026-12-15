FROM python:3.12-slim

RUN apt-get update && apt-get install -y --no-install-recommends wget && rm -rf /var/lib/apt/lists/*

WORKDIR /app

RUN pip install --no-cache-dir openhands-agent-server openhands-sdk openhands-tools openhands-workspace

ENV OH_SESSION_API_KEYS_0=${OH_SESSION_API_KEYS_0}
ENV OH_SECRET_KEY=${OH_SECRET_KEY}
ENV OH_WORKSPACE_DIR=/workspace

VOLUME ["/workspace"]

EXPOSE 8000

HEALTHCHECK --interval=15s --timeout=10s --retries=5 \
  CMD wget --spider -q http://localhost:8000/health || exit 1

CMD ["python", "-m", "openhands.agent_server", "--host", "0.0.0.0", "--port", "8000"]
