# Stage 1: Build dependencies
FROM python:3.12-slim AS build

WORKDIR /app

COPY requirements.txt .

RUN pip install --no-cache-dir --prefix=/install -r requirements.txt


# Stage 2: Production runtime
FROM python:3.12-slim

WORKDIR /app

# Copy installed dependencies from build stage
COPY --from=build /install /usr/local

# Copy only required application files
COPY app/ ./app/
COPY scripts/ ./scripts/

# Create a non-root user
RUN useradd --create-home appuser

USER appuser

EXPOSE 8000

# Application health check
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:8000/health', timeout=3)"

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
