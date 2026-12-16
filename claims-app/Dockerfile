# Day 1 solution: a production-ready image.

# Stage 1: build. Has pip and build tools; none of it reaches the final image.
FROM python:3.12-slim AS build
WORKDIR /build
COPY requirements.txt .
RUN pip install --no-cache-dir --prefix=/install -r requirements.txt

# Stage 2: run. Only Python, the installed packages and our code.
FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1
WORKDIR /app

COPY --from=build /install /usr/local
COPY app ./app
COPY scripts ./scripts

# Run as an ordinary user, never as root.
RUN useradd --create-home --uid 10001 appuser
USER appuser

EXPOSE 8000

# Docker calls /health every 30 seconds. The slim image has no curl, so we use Python.
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:8000/health', timeout=2)" || exit 1

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
