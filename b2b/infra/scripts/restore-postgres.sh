#!/usr/bin/env sh
# Khôi phục bản sao lưu vào database đang chạy (GHI ĐÈ dữ liệu hiện tại). Chạy trong thư mục b2b/:
#   sh infra/scripts/restore-postgres.sh backups/fudii-YYYYmmdd-HHMMSS.dump
set -eu
FILE="${1:?Cần đường dẫn file .dump}"
[ -f "$FILE" ] || { echo "Không thấy $FILE"; exit 1; }
printf "Khôi phục %s sẽ GHI ĐÈ dữ liệu hiện tại. Gõ 'dong y' để tiếp tục: " "$FILE"
read -r answer
[ "$answer" = "dong y" ] || { echo "Đã hủy."; exit 1; }
docker compose exec -T postgres sh -c 'pg_restore -U "$POSTGRES_USER" -d "$POSTGRES_DB" --clean --if-exists --no-owner' < "$FILE"
echo "Đã khôi phục từ $FILE"
