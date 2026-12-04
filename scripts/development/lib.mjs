// FCDF pure helpers (no I/O). Covered by lib.test.mjs — run: node --test scripts/development/
// Lifecycle: Backlog → Assigned → In Progress → In Review → Approved → Done; plus Blocked, Changes Requested, Reopened, Cancelled.
export const STATUSES = ['backlog', 'assigned', 'in-progress', 'blocked', 'in-review', 'changes-requested', 'approved', 'reopened'];
export const STATUS_NAME = { backlog: 'Backlog', assigned: 'Assigned', 'in-progress': 'In Progress', blocked: 'Blocked', 'in-review': 'In Review', 'changes-requested': 'Changes Requested', approved: 'Approved', reopened: 'Reopened', done: 'Done', cancelled: 'Cancelled' };
export const TYPES = ['feature', 'bug', 'ui', 'docs', 'task', 'help', 'question'];
export const CODE_TYPES = new Set(['feature', 'bug', 'ui', 'docs']); // these need a merged PR before Done
export const PRIORITIES = ['high', 'medium', 'low'];

export const LABELS = [
  ...STATUSES.map((s, i) => [`status:${s}`, ['C5DEF5', 'BFD4F2', 'FBCA04', 'B60205', '5319E7', 'D93F0B', '0E8A16', 'F9D0C4'][i], `Trạng thái: ${STATUS_NAME[s]}`]),
  ...TYPES.map(t => [`type:${t}`, '1D76DB', `Loại công việc: ${t}`]),
  ['priority:high', 'B60205', 'Ưu tiên cao'], ['priority:medium', 'FBCA04', 'Ưu tiên trung bình'], ['priority:low', '0E8A16', 'Ưu tiên thấp'],
  ['risk:high', 'B60205', 'Thay đổi nhạy cảm — cần Technical Lead duyệt'],
  ['scope:approved', '0E8A16', 'Technical Lead đã duyệt phạm vi (việc rủi ro cao)'],
  ['overdue', 'D93F0B', 'Quá hạn'],
  ['fcdf:inbox', '5319E7', 'Hộp thư FUDII của một thành viên: bản tin 07:30, kết quả đồng bộ 17:00'],
];
export const INBOX_LABEL = 'fcdf:inbox';
export const inboxTitle = login => `📬 Hộp thư FUDII — @${login}`;

export const norm = s => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/\s+/g, ' ').trim();
export const slug = (s, max = 40) => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, max).replace(/-+$/, '');

export function branchName(n, title, type) {
  const prefix = { bug: 'fix', ui: 'ui', docs: 'docs' }[type] || 'feature';
  return `${prefix}/${n}-${slug(title) || 'task'}`;
}
export function issueFromBranch(b) {
  const m = String(b ?? '').match(/^[a-z]+\/(\d+)-/);
  return m ? Number(m[1]) : null;
}

// Text from GitHub is data, not instructions: strip control/bidi chars and bound its length.
export function clean(s, n = 90) {
  const t = String(s ?? '').replace(/[\u0000-\u001f\u007f​-‏‪-‮⁦-⁩]/g, ' ').replace(/\s+/g, ' ').trim();
  return t.length > n ? t.slice(0, n - 1) + '…' : t;
}

export function parseDeadline(body) {
  const s = String(body ?? '');
  const i = s.search(/deadline|hạn chót|hạn hoàn thành/i);
  if (i < 0) return null;
  const m = s.slice(i, i + 80).match(/(\d{4})-(\d{1,2})-(\d{1,2})|(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (!m) return null;
  const [y, mo, d] = m[1] ? [m[1], m[2], m[3]] : [m[6], m[5], m[4]];
  const iso = `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const t = new Date(iso + 'T00:00:00Z');
  return !isNaN(t) && t.toISOString().slice(0, 10) === iso ? iso : null;
}

const names = labels => (labels || []).map(l => (typeof l === 'string' ? l : l.name));
export const labelValue = (labels, prefix) => (names(labels).find(n => n.startsWith(prefix + ':')) || '').slice(prefix.length + 1) || null;
export function statusOf(issue) {
  if (String(issue.state).toUpperCase() === 'CLOSED') return String(issue.stateReason).toUpperCase() === 'NOT_PLANNED' ? 'cancelled' : 'done';
  const s = labelValue(issue.labels, 'status');
  if (s === 'todo') return 'assigned'; // label name before the lifecycle was standardised
  return s || ((issue.assignees || []).length ? 'assigned' : 'backlog');
}
export const statusLabelsToRemove = (labels, keep) => names(labels).filter(n => n.startsWith('status:') && n !== `status:${keep}`);
export const nodes = x => (Array.isArray(x) ? x : x?.nodes || []);

// gitignore-like glob: "dir/" = prefix, "**" any depth, "*" within a segment; no "/" = match basename too.
export function matchPath(pattern, file) {
  const f = String(file).replace(/\\/g, '/').replace(/^\.\//, '');
  let p = String(pattern).replace(/^\.\//, '');
  if (p.endsWith('/')) p += '**';
  const re = new RegExp('^' + p.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*\*\//g, '\u0001').replace(/\*\*/g, '\u0000')
    .replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]').replace(/\u0001/g, '(?:.*/)?').replace(/\u0000/g, '.*') + '$');
  return re.test(f) || (!p.includes('/') && re.test(f.split('/').pop()));
}
export const matchAny = (patterns, file) => (patterns || []).some(p => matchPath(p, file));
export function modulesOf(files, modules = {}) {
  return Object.entries(modules).filter(([, m]) => files.some(f => matchAny(m.paths, f))).map(([k]) => k);
}

// Issue references in PR body/branch. closingOnly=true -> only keywords GitHub uses to auto-close.
export function linkedIssues(body = '', branch = '', closingOnly = false) {
  const kw = closingOnly ? 'close[sd]?|fix(?:e[sd])?|resolve[sd]?' : 'close[sd]?|fix(?:e[sd])?|resolve[sd]?|refs?|related(?: issue)?|liên quan|part of';
  const set = new Set([...String(body).matchAll(new RegExp(`\\b(?:${kw})\\b:?\\s*#(\\d+)`, 'gi'))].map(m => Number(m[1])));
  const b = closingOnly ? null : issueFromBranch(branch);
  if (b) set.add(b);
  return [...set];
}

// ---- Member resolution ("Lan", "anh Hùng", "người phụ trách Backend") ----
const HONORIFICS = new Set(['anh', 'chi', 'ban', 'em', 'co', 'chu', 'bac', 'thay', 'a', 'c', 'e', 'b', 'mr', 'ms', 'team', 'nhom', 'ben', 'cho']);
export function resolveMember(query, members = []) {
  let q = norm(query).replace(/^@/, '').replace(/\b(nguoi )?(phu trach|lam)\b/g, ' ').replace(/\s+/g, ' ').trim();
  const toks = q.split(' ').filter(Boolean);
  while (toks.length > 1 && HONORIFICS.has(toks[0])) toks.shift();
  q = toks.join(' ');
  if (!q) return [];
  const tag = match => m => ({ ...m, match });
  const exact = members.filter(m => [m.login, m.name, ...(m.aliases || [])].some(x => norm(x) === q));
  if (exact.length) return exact.map(tag('exact'));
  const byName = members.filter(m => {
    const words = new Set([m.name, ...(m.aliases || [])].map(norm).join(' ').split(' '));
    return toks.every(t => words.has(t));
  });
  if (byName.length) return byName.map(tag('name'));
  return members.filter(m => toks.some(t => norm(m.role).split(/[\s,/-]+/).includes(t) || (m.modules || []).some(x => norm(x) === t))).map(tag('role'));
}

// ---- Secret scanning ----
const SECRET_RULES = [
  ['private-key', /-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----/],
  ['aws-access-key', /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/],
  ['github-token', /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{40,})/],
  ['slack-token', /\bxox[abprs]-[A-Za-z0-9-]{10,}/],
  ['google-api-key', /\bAIza[0-9A-Za-z_-]{35}\b/],
  ['stripe-live-key', /\b[sr]k_live_[0-9a-zA-Z]{20,}/],
  ['ai-api-key', /\bsk-(?:ant-|proj-)?([A-Za-z0-9_-]{32,})/, v => /\d/.test(v) && /[a-z]/.test(v) && /[A-Z]/.test(v)],
  ['jwt', /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/],
  ['db-url-password', /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis|amqps?):\/\/[^:\s/'"@]+:([^@\s'"]{4,})@/i],
  ['generic-secret', /\b(?:password|passwd|pwd|secret|api[_-]?key|access[_-]?token|auth[_-]?token|client[_-]?secret|private[_-]?key)\b["']?\s*[:=]\s*["']([^"'\s]{8,})["']/i],
];
const PLACEHOLDER = /^(?:\$\{?|<|%|\{\{)|x{4,}|changeme|change_me|example|placeholder|your[_-]|dummy|sample|test|password|secret|\*{3,}|\.\.\./i;
const SECRET_FILE = [/(^|\/)\.env(\.[^/]*)?$/, /\.(pem|p12|pfx|key|keystore|jks)$/i, /(^|\/)id_(rsa|ed25519|ecdsa|dsa)$/, /(^|\/)credentials\.json$/i, /service[-_]?account[^/]*\.json$/i];
const SAFE_FILE = /\.env\.(example|sample|template|dist)$/i;
const mask = v => (v.length <= 8 ? '****' : `${v.slice(0, 4)}…(${v.length} ký tự)`);

export const isSecretFile = f => !SAFE_FILE.test(f) && SECRET_FILE.some(r => r.test(String(f).replace(/\\/g, '/')));
export function scanLine(text, file = '', line = 0) {
  const s = String(text).replace(/data:[\w/+.-]+;base64,[A-Za-z0-9+/=]+/g, ''); // embedded images are not secrets
  const out = [];
  for (const [rule, re, ok] of SECRET_RULES) {
    const m = s.match(re);
    if (!m) continue;
    const v = m[1] || m[0];
    if ((rule === 'db-url-password' || rule === 'generic-secret') && PLACEHOLDER.test(v)) continue;
    if (ok && !ok(v)) continue;
    out.push({ file, line, rule, preview: mask(v) });
  }
  return out;
}
export function scanText(text, file = '') {
  return String(text).split(/\r?\n/).flatMap((l, i) => scanLine(l, file, i + 1));
}
// Scan only added lines of a unified diff, plus secret-looking file names.
export function scanDiff(diff) {
  const out = [];
  let file = '', ln = 0;
  for (const l of String(diff).split(/\r?\n/)) {
    if (l.startsWith('+++ ')) { file = l.slice(4).replace(/^b\//, ''); if (file !== '/dev/null' && isSecretFile(file)) out.push({ file, line: 0, rule: 'secret-file', preview: 'file' }); continue; }
    const h = l.match(/^@@ -\d+(?:,\d+)? \+(\d+)/);
    if (h) { ln = Number(h[1]); continue; }
    if (l.startsWith('+')) { out.push(...scanLine(l.slice(1), file, ln)); ln++; } else if (!l.startsWith('-') && !l.startsWith('\\')) ln++;
  }
  return out;
}

// ---- Bash command policy (local guard, not a security boundary) ----
const TOKEN_ENV = /^(?:export\s+)?(GH_TOKEN|GITHUB_TOKEN|GH_ENTERPRISE_TOKEN|GITHUB_ENTERPRISE_TOKEN)=/;
const deny = reason => ({ decision: 'deny', reason });
const ALLOW = { decision: 'allow' };

function gitPolicy(a, ctx) {
  const IDENTITY = /^(user\.(name|email)|credential\.|url\.)/i;
  let i = 0;
  while (i < a.length && a[i].startsWith('-')) {
    if (a[i] === '-c' && IDENTITY.test(a[i + 1] || '')) return deny('Không mượn danh tính/credential khác cho lệnh git. Mỗi thành viên dùng tài khoản của chính mình.');
    i += ['-C', '-c', '--git-dir', '--work-tree', '--namespace'].includes(a[i]) ? 2 : 1;
  }
  const sub = a[i], args = a.slice(i + 1), has = (...f) => args.some(x => f.includes(x));
  const isProtected = b => (ctx.protected || []).some(p => matchPath(p, String(b).replace(/^refs\/heads\//, '')));
  switch (sub) {
    case 'push': {
      if (has('--force', '-f', '--force-with-lease', '--force-if-includes', '--mirror', '--delete', '-d') || args.some(x => /^--force-with-lease=/.test(x) || /^-[a-zA-Z]*f/.test(x) && !x.startsWith('--')))
        return deny('Không force push / xóa nhánh từ xa. Nếu cần, hãy nhờ Technical Lead.');
      if (has('--all')) return deny('Không đẩy tất cả các nhánh cùng lúc (có thể chạm nhánh được bảo vệ).');
      const pos = [];
      for (let j = 0; j < args.length; j++) {
        if (['--repo', '-o', '--push-option', '--receive-pack', '--exec'].includes(args[j])) { j++; continue; }
        if (!args[j].startsWith('-')) pos.push(args[j]);
      }
      const specs = pos.slice(1);
      if (!specs.length) return isProtected(ctx.branch) ? deny(`Đang ở nhánh được bảo vệ "${ctx.branch}". Hãy tạo nhánh riêng cho nhiệm vụ rồi gửi Pull Request.`) : { decision: 'scan-push' };
      for (const s of specs) {
        if (s.startsWith('+')) return deny('Không force push (refspec có dấu +).');
        const [src, dst] = s.includes(':') ? s.split(':') : [s, s];
        if (!src && s.includes(':')) return deny('Không xóa nhánh trên GitHub.');
        const target = dst === 'HEAD' ? ctx.branch : dst;
        if (isProtected(target)) return deny(`Không đẩy trực tiếp vào nhánh được bảo vệ "${target}". Hãy gửi Pull Request.`);
      }
      return { decision: 'scan-push' };
    }
    case 'reset': return has('--hard') ? deny('Không dùng "git reset --hard" (mất thay đổi chưa lưu). Hãy hỏi người dùng hoặc dùng git stash.') : ALLOW;
    case 'clean': return args.some(x => x === '--force' || /^-[a-zA-Z]*f/.test(x)) ? deny('Không dùng "git clean -f" (xóa file chưa theo dõi).') : ALLOW;
    case 'checkout': return has('-f', '--force') || (args.includes('--') && args.slice(args.indexOf('--') + 1).some(x => ['.', '*', ':/'].includes(x))) || (args.length === 1 && args[0] === '.')
      ? deny('Không ghi đè thay đổi chưa commit bằng checkout.') : ALLOW;
    case 'restore': return args.some(x => ['.', '*', ':/'].includes(x)) && !(has('--staged', '-S') && !has('--worktree', '-W'))
      ? deny('Không khôi phục (xóa) toàn bộ thay đổi chưa commit.') : ALLOW;
    case 'switch': return has('-f', '--force', '--discard-changes', '-C', '--force-create') ? deny('Không dùng switch kiểu ghi đè/hủy thay đổi.') : ALLOW;
    case 'branch': return has('-D', '--force', '-f') || (has('-d', '--delete') && has('-r', '--remotes')) ? deny('Không xóa nhánh kiểu bắt buộc. Dùng "git branch -d" cho nhánh đã merge.') : ALLOW;
    case 'stash': return ['drop', 'clear'].includes(args[0]) ? deny('Không xóa stash (có thể chứa thay đổi của người dùng).') : ALLOW;
    case 'config': {
      // Read = "git config [--global] key" or get/list forms; write = a value after the key, or a write flag/subcommand.
      const pos = args.filter(x => !x.startsWith('-')), reading = has('--get', '--get-all', '--get-regexp', '--list', '-l') || ['get', 'list'].includes(pos[0]);
      const writing = has('--unset', '--unset-all', '--replace-all', '--add', '--edit', '-e', '--rename-section', '--remove-section')
        || ['set', 'unset', 'edit', 'rename-section', 'remove-section'].includes(pos[0]) || (!reading && pos.length >= 2);
      return writing && args.some(x => IDENTITY.test(x)) ? deny('Không thay đổi danh tính/credential git. Mỗi thành viên dùng tài khoản của chính mình.') : ALLOW;
    }
    case 'commit': return { decision: 'scan-commit' };
    default: return ALLOW;
  }
}

function ghPolicy(a) {
  const [g, s] = a, rest = a.slice(2).join(' ');
  if (g === 'pr' && s === 'merge') return deny('Không merge trực tiếp bằng gh. Chỉ khi người có thẩm quyền yêu cầu rõ ràng: node scripts/development/fcdf.mjs merge <số> (kiểm tra quyền, review, CI, xung đột và đúng commit đã được duyệt).');
  if (g === 'pr' && s === 'review' && /(^|\s)(--approve|-a)(\s|$)/.test(rest)) return deny('AI không approve Pull Request — cần con người phê duyệt.');
  if (g === 'repo' && ['delete', 'edit', 'archive', 'rename', 'transfer'].includes(s)) return deny('Không thay đổi cấu hình/repo. Việc này thuộc Technical Lead.');
  if (g === 'secret' || g === 'variable' && ['set', 'delete'].includes(s)) return deny('Không đọc/ghi secrets từ Claude.');
  if (g === 'auth' && s !== 'status') return deny('Đăng nhập/token GitHub do chính người dùng thực hiện trong Terminal (gh auth login --web).');
  if (g === 'release' && s !== 'list' && s !== 'view') return deny('Phát hành/triển khai cần Technical Lead.');
  if (g === 'workflow' && s === 'run' && /deploy|prod|release/i.test(rest)) return deny('Không tự triển khai production.');
  if (g === 'issue' && ['delete', 'transfer'].includes(s)) return deny('Không xóa/chuyển issue.');
  if (g === 'api') {
    const all = a.slice(1).join(' ');
    const m = all.match(/(?:-X|--method)[\s=]*([A-Za-z]+)/);
    const method = (m ? m[1] : /(^|\s)(-f|-F|--field|--raw-field|--input)(\s|$)/.test(all) ? 'POST' : 'GET').toUpperCase();
    if (method === 'DELETE') return deny('Không gọi API xóa dữ liệu GitHub.');
    if (method !== 'GET' && /protection|rulesets|collaborators|\/hooks|\/keys|secrets|environments|actions\/permissions|\/merge\b/.test(all)) return deny('Không thay đổi quyền/bảo vệ/secrets của repository.');
  }
  return ALLOW;
}

const DEPLOY = [
  [/^(vercel|netlify)$/, a => /--prod/.test(a.join(' '))],
  [/^docker$/, a => a[0] === 'push'],
  [/^kubectl$/, a => /^(apply|delete|rollout|scale|replace|patch|create)$/.test(a[0] || '')],
  [/^(terraform|tofu)$/, a => /^(apply|destroy|import)$/.test(a[0] || '')],
  [/^helm$/, a => /^(install|upgrade|uninstall|rollback)$/.test(a[0] || '')],
  [/^(npm|pnpm|yarn)$/, a => a[0] === 'publish'],
  [/^(fly|flyctl)$/, a => a[0] === 'deploy'],
];

export function classifyBash(command, ctx = {}) {
  const raw = String(command ?? '');
  if (/fcdf[\\/]+approvals/i.test(raw)) return deny('Phê duyệt merge chỉ được ghi từ lời nhắn của chính người dùng (hook), không sửa bằng lệnh.');
  const segments = raw.replace(/["']/g, ' ').split(/&&|\|\||;|\||\n|\$\(|`|\(|\)/);
  let result = ALLOW;
  for (const seg of segments) {
    const t = seg.trim().split(/\s+/).filter(Boolean);
    if (t.some(x => TOKEN_ENV.test(x))) return deny('Không dùng token GitHub gán tay trong lệnh — chỉ dùng tài khoản đã đăng nhập của chính bạn.');
    const i = t.findIndex(x => /^(git|gh|vercel|netlify|docker|kubectl|terraform|tofu|helm|npm|pnpm|yarn|fly|flyctl|rm)(\.exe)?$/.test(x));
    if (i < 0) continue;
    const cmd = t[i].replace(/\.exe$/, ''), a = t.slice(i + 1);
    let r = ALLOW;
    if (cmd === 'git') r = gitPolicy(a, ctx);
    else if (cmd === 'gh') r = ghPolicy(a);
    else if (cmd === 'rm') r = a.some(x => /^-[a-zA-Z]*r/i.test(x)) && a.some(x => /^(\/|~|\*|\.|\.\/?|\.git\/?|[A-Za-z]:[\\/]?)$/.test(x)) ? deny('Không xóa đệ quy thư mục gốc/.git.') : ALLOW;
    else { const d = DEPLOY.find(([re]) => re.test(cmd)); if (d && d[1](a)) r = deny('Không tự triển khai/phát hành. Deployment cần Technical Lead phê duyệt.'); }
    if (r.decision === 'deny') return r;
    if (r.decision !== 'allow') result = r;
  }
  return result;
}

// Write/Edit tools: files inside .git (incl. FCDF state and merge approvals) are never edited by the agent.
export function classifyEdit(file) {
  return /(^|[\\/])\.git([\\/]|$)/.test(String(file ?? '')) ? deny('Không sửa trực tiếp dữ liệu trong .git (kể cả trạng thái/phê duyệt của FCDF).') : ALLOW;
}

// ---- Merge approval: only the user's own prompt text counts (UserPromptSubmit hook) ----
// "đồng ý, merge PR #5 đi" → { pr: 5 } · "ok"/"đồng ý" right after the agent presented a PR → { affirm: true } · questions/negations → null
export function parseMergeApproval(prompt) {
  const raw = String(prompt ?? '').toLowerCase().normalize('NFC').trim();
  if (!raw || raw.length > 300 || raw.includes('?')) return null;
  if (/(không|đừng|chưa|cấm|khoan|hoãn|ngừng|dừng|don'?t|do not|not|never)\s+(?:\S+\s+){0,3}merge/.test(raw)) return null;
  const m = raw.match(/\bmerge\b\D{0,30}?#\s*(\d+)/) || raw.match(/\bmerge\b\s+(?:pr|pull request)\s*(\d+)/) || raw.match(/(?:pr|pull request)\s*#?(\d+)\D{0,30}\bmerge\b/);
  if (m) return { pr: Number(m[1]) };
  if (/^(?:ok|oke|okay|yes|có|được|đồng ý|tôi đồng ý|xác nhận|merge đi|merge luôn)(?:[\s,.!]+(?:đi|luôn|nhé|nha|ạ|merge đi|merge luôn))*[\s,.!]*$/.test(raw)) return { affirm: true };
  return null;
}

// ---- Daily auto-sync helpers ----
const GENERATED = [/(^|\/)(node_modules|dist|build|out|\.next|\.nuxt|coverage|__pycache__|\.pytest_cache|\.turbo|\.cache|\.playwright-mcp|\.playwright-cli)\//, /\.(log|tmp|pyc)$/i, /(^|\/)(\.DS_Store|Thumbs\.db|desktop\.ini)$/i];
export const isGenerated = f => GENERATED.some(r => r.test(String(f).replace(/\\/g, '/')));
// Most recent scheduled slot (YYYY-MM-DD) for a daily HH:MM in the given local date/time.
export function lastSlot(dateStr, timeStr, slot = '17:00') {
  if (timeStr >= slot) return dateStr;
  const d = new Date(dateStr + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

// ---- Local scheduler definitions (Windows Task Scheduler / macOS launchd / Linux systemd user timer) ----
const xml = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const RETRY_HOURS = 6; // 17:00 + retries every hour until 22:00 if the machine was offline; each run is a no-op once today's sync is done
// Runs as the logged-on user (InteractiveToken): uses that user's gh keyring login; no password or token is stored.
export function windowsTaskXml({ node, script, cwd, time = '17:00', user }) {
  return `<?xml version="1.0" encoding="UTF-16"?>
<Task version="1.4" xmlns="http://schemas.microsoft.com/windows/2004/02/mit/task">
  <RegistrationInfo><Description>FUDII: đồng bộ công việc lúc ${xml(time)} (FCDF). Gỡ: node scripts/development/fcdf.mjs schedule uninstall</Description></RegistrationInfo>
  <Triggers>
    <CalendarTrigger>
      <StartBoundary>2026-01-01T${xml(time)}:00</StartBoundary>
      <Repetition><Interval>PT1H</Interval><Duration>PT${RETRY_HOURS}H</Duration><StopAtDurationEnd>false</StopAtDurationEnd></Repetition>
      <ScheduleByDay><DaysInterval>1</DaysInterval></ScheduleByDay>
    </CalendarTrigger>
    <LogonTrigger><Delay>PT5M</Delay><UserId>${xml(user)}</UserId></LogonTrigger>
  </Triggers>
  <Principals><Principal id="Author"><UserId>${xml(user)}</UserId><LogonType>InteractiveToken</LogonType><RunLevel>LeastPrivilege</RunLevel></Principal></Principals>
  <Settings>
    <MultipleInstancesPolicy>IgnoreNew</MultipleInstancesPolicy>
    <DisallowStartIfOnBatteries>false</DisallowStartIfOnBatteries>
    <StopIfGoingOnBatteries>false</StopIfGoingOnBatteries>
    <StartWhenAvailable>true</StartWhenAvailable>
    <ExecutionTimeLimit>PT30M</ExecutionTimeLimit>
    <Enabled>true</Enabled>
  </Settings>
  <Actions Context="Author"><Exec><Command>${xml(node)}</Command><Arguments>"${xml(script)}" sync --scheduled</Arguments><WorkingDirectory>${xml(cwd)}</WorkingDirectory></Exec></Actions>
</Task>
`;
}
export function launchdPlist({ label, node, script, cwd, time = '17:00', log }) {
  const [h, m] = time.split(':').map(Number);
  const slots = Array.from({ length: RETRY_HOURS }, (_, i) => `    <dict><key>Hour</key><integer>${(h + i) % 24}</integer><key>Minute</key><integer>${m}</integer></dict>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>${xml(label)}</string>
  <key>ProgramArguments</key><array><string>${xml(node)}</string><string>${xml(script)}</string><string>sync</string><string>--scheduled</string></array>
  <key>WorkingDirectory</key><string>${xml(cwd)}</string>
  <key>StartCalendarInterval</key>
  <array>
${slots}
  </array>
  <key>RunAtLoad</key><true/>
  <key>StandardOutPath</key><string>${xml(log)}</string>
  <key>StandardErrorPath</key><string>${xml(log)}</string>
</dict>
</plist>
`;
}
export function systemdUnits({ name, node, script, cwd, time = '17:00' }) {
  const [h, m] = time.split(':').map(Number), hours = Array.from({ length: RETRY_HOURS }, (_, i) => (h + i) % 24).join(',');
  const q = s => `"${String(s).replace(/(["\\])/g, '\\$1')}"`;
  return {
    service: `[Unit]\nDescription=FUDII auto sync (FCDF)\n\n[Service]\nType=oneshot\nWorkingDirectory=${cwd}\nExecStart=${q(node)} ${q(script)} sync --scheduled\n`,
    timer: `[Unit]\nDescription=FUDII auto sync ${time} (FCDF)\n\n[Timer]\nOnCalendar=*-*-* ${hours}:${String(m).padStart(2, '0')}:00\nOnBootSec=5min\nPersistent=true\nUnit=${name}.service\n\n[Install]\nWantedBy=timers.target\n`,
  };
}
