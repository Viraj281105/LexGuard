FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app
COPY pyproject.toml ./
COPY src ./src
RUN pip install --no-cache-dir ".[api,groq,pdf,docx]" \
 && useradd -m app
USER app
EXPOSE 8080
# Secrets (GROQ_API_KEY, LEXGUARD_API_KEYS, GOOGLE_TTS_KEY) are injected at runtime, never baked in.
CMD ["uvicorn", "lexguard.api:create_app", "--factory", "--host", "0.0.0.0", "--port", "8080"]

