<#
  FUDII - cài đặt môi trường cho Windows. Chạy lại nhiều lần vẫn an toàn (chỉ cài/thiết lập phần còn thiếu).
  Cách chạy (PowerShell, tại thư mục dự án hoặc bất kỳ đâu):
    powershell -ExecutionPolicy Bypass -File scripts\development\bootstrap.ps1 [-Repo to-chuc/ten-repo] [-Dir C:\fudii] [-Yes] [-DryRun]
  -DryRun: chỉ liệt kê việc sẽ làm, không cài/không đổi gì.
#>
param([string]$Repo = "", [string]$Dir = "", [switch]$Yes, [switch]$DryRun)
try { [Console]::OutputEncoding = [Text.Encoding]::UTF8 } catch { }

function Say($m) { Write-Host "[FUDII] $m" }
function Has($c) { [bool](Get-Command $c -ErrorAction SilentlyContinue) }
function Ask($q) { if ($Yes -or $DryRun) { return $true }; $a = Read-Host "$q [Y/n]"; return ($a -eq "" -or $a -match '^[yYcC]') }
function AskText($q) { if ($DryRun) { Say "(dry-run) sẽ hỏi: $q"; return "" }; return Read-Host $q }
function Run($desc, [scriptblock]$block) { if ($DryRun) { Say "(dry-run) $desc" } else { Say $desc; & $block } }
function RefreshPath { $env:Path = [Environment]::GetEnvironmentVariable("Path", "Machine") + ";" + [Environment]::GetEnvironmentVariable("Path", "User") }

# 1. Công cụ bắt buộc: Git, GitHub CLI, Node.js LTS (qua winget)
$tools = @(
  @{ cmd = "git";  id = "Git.Git";           name = "Git" },
  @{ cmd = "gh";   id = "GitHub.cli";        name = "GitHub CLI" },
  @{ cmd = "node"; id = "OpenJS.NodeJS.LTS"; name = "Node.js LTS" }
)
foreach ($t in $tools) {
  if (Has $t.cmd) { Say "$($t.name): đã có"; continue }
  if (-not (Has "winget")) { Say "Thiếu $($t.name) và không có winget. Cài thủ công từ trang chủ rồi chạy lại script."; exit 1 }
  if (Ask "Cài $($t.name)?") {
    Run "Cài $($t.name) bằng winget" { winget install --id $t.id -e --source winget --accept-package-agreements --accept-source-agreements }
    RefreshPath
  }
}

# 2. Đăng nhập GitHub bằng tài khoản của chính bạn (mở trình duyệt, không nhập token tay)
if (Has "gh") {
  gh auth status *> $null
  if ($LASTEXITCODE -ne 0) { Run "Đăng nhập GitHub (trình duyệt sẽ mở)" { gh auth login --web --git-protocol https } }
  else { Say "GitHub: đã đăng nhập" }
}

# 3. Lấy mã nguồn (bỏ qua nếu đang đứng trong repo)
$inRepo = (Has "git") -and ((git rev-parse --is-inside-work-tree 2>$null) -eq "true")
if (-not $inRepo) {
  if (-not $Repo) { $Repo = AskText "Nhập repository GitHub (vd: to-chuc/fudii)" }
  if (-not $Dir) { $Dir = Join-Path $HOME "fudii" }
  if (Test-Path $Dir) { Say "Đã có thư mục $Dir" }
  elseif ($Repo) { Run "Tải mã nguồn $Repo về $Dir" { gh repo clone $Repo $Dir } }
  if ((Test-Path $Dir) -and -not $DryRun) { Set-Location $Dir }
}

# 4. Danh tính Git = tên và email GitHub của chính bạn
if (Has "git") {
  if (-not (git config --global user.name)) { $n = AskText "Tên hiển thị của bạn"; if ($n) { Run "Đặt tên Git" { git config --global user.name $n } } }
  if (-not (git config --global user.email)) { $e = AskText "Email tài khoản GitHub của bạn"; if ($e) { Run "Đặt email Git" { git config --global user.email $e } } }
}

# 5. Plugin Claude Code đã được duyệt (docs/development/SKILL_REGISTRY.md)
if (Has "claude") {
  Run "Đăng ký marketplace chính thức" { claude plugin marketplace add anthropics/claude-plugins-official *> $null }
  foreach ($p in @("superpowers", "frontend-design")) { Run "Cài plugin $p" { claude plugin install "$p@claude-plugins-official" --scope project } }
} else {
  Say "Không thấy Claude Code CLI. Nếu dùng VS Code: mở Claude Code, gõ /plugin install superpowers@claude-plugins-official"
}

# 6. File môi trường local (khi dự án có .env.example)
if ((Test-Path ".env.example") -and -not (Test-Path ".env")) { Run "Tạo .env từ .env.example (điền giá trị local của bạn)" { Copy-Item .env.example .env } }

# 7. Kiểm tra môi trường + xem việc được giao
if ((Has "node") -and (Test-Path "scripts/development/fcdf.mjs")) {
  node scripts/development/fcdf.mjs doctor
  # 8. Lịch đồng bộ 17:00 trên máy này — chỉ cài khi đồng ý; gỡ bất cứ lúc nào: node scripts/development/fcdf.mjs schedule uninstall
  if ($DryRun) { node scripts/development/fcdf.mjs schedule install --dry-run }
  elseif (Ask "Bật đồng bộ tự động 17:00 hằng ngày? (lưu công việc dở dang lên nhánh riêng của bạn trên GitHub, không đụng bản chính, không merge)") { node scripts/development/fcdf.mjs schedule install }
  if (-not $DryRun) { node scripts/development/fcdf.mjs inbox }
}
Say "Xong. Mở thư mục dự án trong VS Code, mở Claude Code và nói: 'Tôi có nhiệm vụ mới không?'"
