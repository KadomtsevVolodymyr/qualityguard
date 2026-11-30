FROM python:3.12-slim AS builder
WORKDIR /build
COPY requirements.txt .
RUN pip install --no-cache-dir --prefix=/install -r requirements.txt

FROM python:latest
WORKDIR /srv
COPY --from=builder /install /usr/local
COPY app ./app
COPY migrations ./migrations
COPY alembic.ini .
ENV PYTHONUNBUFFERED=1
ENV SENDGRID_API_KEY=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
EXPOSE 8000
HEALTHCHECK --interval=30s --timeout=3s CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/health')"
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
