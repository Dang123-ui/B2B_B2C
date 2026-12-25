FROM python:3.12-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
RUN useradd --create-home --uid 1000 app && chown -R app /app
USER app
EXPOSE 8000
# shortcut: migrate on start is fine for one API container; move to a release step when scaling out
# SEED_REFERENCE_DATA=true chỉ dùng cho dev/CI: nạp dữ liệu từ bản thiết kế FOOD2BIZ (không có giá)
CMD ["sh", "-c", "alembic upgrade head && if [ \"$SEED_REFERENCE_DATA\" = true ]; then python -m app.cli seed-reference; fi && exec uvicorn app.main:app --host 0.0.0.0 --port 8000 --timeout-graceful-shutdown 30 --no-access-log"]
