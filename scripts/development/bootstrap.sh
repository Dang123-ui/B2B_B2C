#!/usr/bin/env bash
# FUDII - cài đặt môi trường cho macOS/Linux. Chạy lại nhiều lần vẫn an toàn.
#   bash scripts/development/bootstrap.sh [to-chuc/ten-repo] [--yes] [--dry-run]
set -uo pipefail
REPO=""; DRY=0; YES=0
for a in "$@"; do case "$a" in --dry-run) DRY=1 ;; --yes) YES=1 ;; *) REPO="$a" ;; esac; done
say() { printf '[FUDII] %s\n' "$*"; }
has() { command -v "$1" >/dev/null 2>&1; }
ask() { [ "$YES" = 1 ] || [ "$DRY" = 1 ] && return 0; read -r -p "$1 [Y/n] " x; [ -z "$x" ] || [[ "$x" =~ ^[yYcC] ]]; }
input() { if [ "$DRY" = 1 ]; then say "(dry-run) sẽ hỏi: $1" >&2; echo ""; else read -r -p "$1: " x; echo "$x"; fi; }
run() { local d="$1"; shift; if [ "$DRY" = 1 ]; then say "(dry-run) $d"; else say "$d"; "$@"; fi; }
need() { # lệnh, gói brew, gói apt
  if has "$1"; then say "$1: đã có"; return; fi
  ask "Cài $1?" || return 0
  if has brew; then run "brew install $2" brew install "$2"
  elif has apt-get; then run "apt-get install $3" sudo apt-get install -y "$3"
  else say "Không có brew/apt — hãy cài $1 thủ công rồi chạy lại."; fi
}

need git git git; need gh gh gh; need node node nodejs

if has gh && ! gh auth status >/dev/null 2>&1; then run "Đăng nhập GitHub (trình duyệt sẽ mở)" gh auth login --web --git-protocol https; fi

if ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
  [ -n "$REPO" ] || REPO=$(input "Nhập repository GitHub (vd: to-chuc/fudii)")
  DIR="$HOME/fudii"
  if [ -d "$DIR" ]; then say "Đã có thư mục $DIR"; elif [ -n "$REPO" ]; then run "Tải mã nguồn $REPO về $DIR" gh repo clone "$REPO" "$DIR"; fi
  [ "$DRY" = 1 ] || cd "$DIR" 2>/dev/null || true
fi

if has git; then
  [ -n "$(git config --global user.name)" ] || { n=$(input "Tên hiển thị của bạn"); [ -z "$n" ] || run "Đặt tên Git" git config --global user.name "$n"; }
  [ -n "$(git config --global user.email)" ] || { e=$(input "Email tài khoản GitHub của bạn"); [ -z "$e" ] || run "Đặt email Git" git config --global user.email "$e"; }
fi

if has claude; then
  run "Đăng ký marketplace chính thức" claude plugin marketplace add anthropics/claude-plugins-official || true
  for p in superpowers frontend-design; do run "Cài plugin $p" claude plugin install "$p@claude-plugins-official" --scope project || true; done
else
  say "Không thấy Claude Code CLI. Nếu dùng VS Code: mở Claude Code, gõ /plugin install superpowers@claude-plugins-official"
fi

if [ -f .env.example ] && [ ! -f .env ]; then run "Tạo .env từ .env.example" cp .env.example .env; fi

if has node && [ -f scripts/development/fcdf.mjs ]; then
  node scripts/development/fcdf.mjs doctor || true
  # Lịch đồng bộ 17:00 — chỉ cài khi đồng ý; gỡ: node scripts/development/fcdf.mjs schedule uninstall
  if [ "$DRY" = 1 ]; then node scripts/development/fcdf.mjs schedule install --dry-run || true
  elif ask "Bật đồng bộ tự động 17:00 hằng ngày? (lưu việc dở dang lên nhánh riêng trên GitHub, không đụng bản chính)"; then node scripts/development/fcdf.mjs schedule install || true; fi
  [ "$DRY" = 1 ] || node scripts/development/fcdf.mjs inbox || true
fi
say "Xong. Mở Claude Code và nói: 'Tôi có nhiệm vụ mới không?'"
