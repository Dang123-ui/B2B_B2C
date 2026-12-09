#!/usr/bin/env sh
# Sao lưu PostgreSQL (định dạng custom của pg_dump, nén sẵn). Chạy trong thư mục b2b/:
#   sh infra/scripts/backup-postgres.sh              → backups/fudii-YYYYmmdd-HHMMSS.dump
# Khôi phục: sh infra/scripts/restore-postgres.sh backups/<file>.dump
# Sao lưu độc lập với snapshot máy chủ; cần diễn tập khôi phục định kỳ.
set -eu
mkdir -p backups
FILE="backups/fudii-$(date +%Y%m%d-%H%M%S).dump"
docker compose exec -T postgres sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > "$FILE"
echo "Đã sao lưu: $FILE ($(wc -c < "$FILE") bytes)"
