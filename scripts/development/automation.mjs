// FCDF automation — deterministic code, no LLM calls, no Claude Code needed:
//   briefing   personalised 07:30 task briefing, posted to each member's inbox issue (GitHub notifies the member)
//   syncRun    local 17:00 checkpoint of task branches → push → draft PR → issue progress (run by the OS scheduler)
//   schedule   install/status/configure/pause/resume/uninstall the OS scheduler entry (Windows/macOS/Linux)
//   syncStatus per-member sync results, for the Technical Lead report and briefing
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import * as L from './lib.mjs';
import { CFG_ROOT, ROOT, PERM, Refused, git, isRepo, hasRemote, config, techLeads, cacheDir, load, save, tmpFile, gh, me, fmtDate, today, now, nowHM, isInboxIssue } from './core.mjs';

const SYNC_MARK = d => `<!-- fcdf:sync:${d} -->`;
const BRIEF_MARK = d => `<!-- fcdf:briefing:${d} -->`;
const plusDays = (d, n) => { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const tick = l => '`' + l + '`'; // colleagues are named without "@" so a briefing notifies only its recipient
const WEEKDAY = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const sleep = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

// ---------------- member inbox issue (one per member, created on first use) ----------------
async function findInboxIssue(login) {
  const title = L.inboxTitle(login);
  const byLabel = await gh(['issue', 'list', '--state', 'open', '--label', L.INBOX_LABEL, '--limit', '200', '--json', 'number,title']);
  const hit = byLabel.find(i => i.title === title);
  if (hit) return hit.number;
  const byTitle = await gh(['issue', 'list', '--state', 'open', '--search', `Hộp thư FUDII ${login} in:title`, '--limit', '20', '--json', 'number,title']);
  return byTitle.find(i => i.title === title)?.number || null;
}
async function ensureInboxIssue(login, perm) {
  const n = await findInboxIssue(login);
  if (n) return n;
  const body = `Hộp thư tự động của @${login} do FCDF quản lý — **không đóng issue này**.\n- 07:30: bản tin việc cần làm hôm nay (bạn nhận thông báo GitHub/email vì được nhắc tên).\n- 17:00: kết quả đồng bộ công việc trên máy bạn (nếu đã cài lịch tự động).\nTắt bản tin: Technical Lead đặt \`"briefing": false\` cho bạn trong .github/fcdf/team.json.\n<!-- fcdf:inbox -->`;
  const args = ['issue', 'create', '--title', L.inboxTitle(login), '--body-file', tmpFile(body)];
  if (PERM[perm] >= PERM.TRIAGE) args.push('--label', L.INBOX_LABEL, '--assignee', login);
  const url = await gh(args, { json: false });
  return Number((url.match(/\/issues\/(\d+)/) || [])[1]);
}
// Briefing: never post the same day twice. Sync: a re-run the same day edits the author's own last comment.
async function postOnce(n, text, marker) {
  const v = await gh(['issue', 'view', String(n), '--json', 'comments']);
  if ((v.comments || []).some(c => (c.body || '').includes(marker))) return 'exists';
  await gh(['issue', 'comment', String(n), '--body-file', tmpFile(text)], { json: false });
  return 'created';
}
async function upsertMine(n, text, marker, login) {
  const v = await gh(['issue', 'view', String(n), '--json', 'comments']);
  const mine = (v.comments || []).filter(c => c.author?.login === login);
  const edit = (mine[mine.length - 1]?.body || '').includes(marker);
  await gh(['issue', 'comment', String(n), ...(edit ? ['--edit-last'] : []), '--body-file', tmpFile(text)], { json: false });
  return edit ? 'updated' : 'created';
}

// ---------------- sync results recorded on GitHub (for the Technical Lead) ----------------
export const SYNC_LABEL = { ok: '✅ đã đồng bộ', nochange: 'không có thay đổi', stopped: '⚠ dừng để an toàn', failed: '❌ đồng bộ thất bại', missing: 'chưa đồng bộ (máy tắt/mất mạng hoặc chưa cài lịch)' };
export async function syncStatus(date, cfg = config()) {
  const list = await gh(['issue', 'list', '--state', 'open', '--label', L.INBOX_LABEL, '--limit', '200', '--json', 'number,title,comments']);
  const res = {};
  for (const m of cfg.members) {
    const i = list.find(x => x.title === L.inboxTitle(m.login));
    const c = i && [...(i.comments || [])].reverse().find(x => (x.body || '').includes(SYNC_MARK(date)));
    res[m.login] = (c && (c.body.match(/Trạng thái: (ok|nochange|stopped|failed)/) || [])[1]) || 'missing';
  }
  return res;
}

// ---------------- 07:30 briefing ----------------
function briefingFor(m, d, lead) {
  const { tasks, prs, merged, t, cfg, sync } = d;
  const due = i => L.parseDeadline(i.body);
  const mine = tasks.filter(i => (i.assignees || []).some(a => a.login === m.login));
  const rank = i => { const s = L.statusOf(i), dd = due(i); return dd && dd < t ? 0 : dd === t ? 1 : L.labelValue(i.labels, 'priority') === 'high' ? 2 : s === 'changes-requested' ? 3 : s === 'in-progress' ? 4 : s === 'blocked' ? 6 : 5; };
  mine.sort((a, b) => rank(a) - rank(b) || a.number - b.number);
  const fresh = i => now() - Date.parse(i.createdAt || 0) < 864e5;
  const line = (i, k) => {
    const s = L.statusOf(i), dd = due(i), pri = L.labelValue(i.labels, 'priority');
    const open = L.nodes(i.blockedBy).filter(b => b.state !== 'CLOSED');
    return `${k + 1}. #${i.number} — ${L.clean(i.title, 70)}${fresh(i) ? ' [MỚI]' : ''} · ${L.STATUS_NAME[s]}${pri === 'high' ? ' · ưu tiên cao' : ''}${dd ? (dd < t ? ` · QUÁ HẠN (${fmtDate(dd)})` : dd === t ? ' · hạn hôm nay' : ` · hạn ${fmtDate(dd)}`) : ''}${open.length ? ` · đang chờ ${open.map(b => '#' + b.number).join(', ')}` : ''}`;
  };
  const reviews = prs.filter(p => !p.isDraft && (p.reviewRequests || []).some(r => r.login === m.login));
  const changes = prs.filter(p => p.author?.login === m.login && p.reviewDecision === 'CHANGES_REQUESTED');
  const asks = tasks.filter(i => !(i.assignees || []).some(a => a.login === m.login) && String(i.body || '').includes('@' + m.login));
  const out = [];
  if (mine.length) out.push(`Bạn có ${mine.length} nhiệm vụ cần xử lý:`, ...mine.slice(0, 10).map(line));
  if (mine.length > 10) out.push(`… và ${mine.length - 10} nhiệm vụ khác.`);
  if (reviews.length) out.push('Cần bạn review: ' + reviews.map(p => `PR #${p.number} của ${tick(p.author?.login)}`).join(' · '));
  if (changes.length) out.push('PR của bạn cần sửa theo góp ý: ' + changes.map(p => `PR #${p.number}`).join(' · '));
  if (asks.length) out.push('Được nhắc tên / nhờ hỗ trợ: ' + asks.slice(0, 5).map(i => `#${i.number} ${L.clean(i.title, 50)}`).join(' · '));
  const myMods = new Set(mine.map(i => L.labelValue(i.labels, 'module')).filter(Boolean));
  const important = merged.map(p => { const mods = L.modulesOf((p.files || []).map(f => f.path), cfg.modules), sens = (p.files || []).some(f => L.matchAny(cfg.sensitivePaths, f.path)); return { p, mods, sens }; })
    .filter(x => x.sens || x.mods.some(k => myMods.has(k)) || lead);
  if (important.length) out.push('Thay đổi 24 giờ qua: ' + important.slice(0, 6).map(({ p, mods, sens }) => `PR #${p.number} của ${tick(p.author?.login)} đã merge${mods.length ? ` (${mods.join(', ')})` : ''}${sens ? ' ⚠ chạm vùng nhạy cảm' : ''}`).join(' · '));
  if (lead) {
    const by = {};
    for (const i of tasks) if (L.statusOf(i) === 'in-progress') for (const a of i.assignees || []) (by[a.login] ||= []).push('#' + i.number);
    const blocked = tasks.filter(i => L.statusOf(i) === 'blocked'), overdue = tasks.filter(i => due(i) && due(i) < t);
    const waiting = prs.filter(p => !p.isDraft && p.reviewDecision !== 'APPROVED'), ready = prs.filter(p => !p.isDraft && p.reviewDecision === 'APPROVED');
    const scope = tasks.filter(i => (i.labels || []).some(l => l.name === 'risk:high') && !(i.labels || []).some(l => l.name === 'scope:approved'));
    out.push(...(out.length ? [''] : []), '**Tổng quan nhóm (Technical Lead):**',
      `- Đang làm: ${Object.entries(by).map(([k, v]) => `${tick(k)} ${v.join(' ')}`).join(' · ') || 'chưa có'}`,
      `- Bị chặn: ${blocked.map(i => `#${i.number}${L.nodes(i.blockedBy).length ? ` (chờ ${L.nodes(i.blockedBy).map(b => '#' + b.number).join(',')})` : ''}`).join(' · ') || 'không'}`,
      `- Quá hạn: ${overdue.map(i => `#${i.number} (${(i.assignees || []).map(a => tick(a.login)).join(',') || 'chưa giao'})`).join(' · ') || 'không'}`,
      `- PR chờ review: ${waiting.map(p => '#' + p.number).join(' ') || 'không'} · PR đã duyệt chờ merge: ${ready.map(p => '#' + p.number).join(' ') || 'không'}`,
      `- Việc rủi ro cao chờ duyệt phạm vi (scope:approved): ${scope.map(i => '#' + i.number).join(' ') || 'không'}`,
      `- Đồng bộ 17:00 hôm qua: ${Object.entries(sync).map(([k, v]) => `${tick(k)} ${SYNC_LABEL[v]}`).join(' · ') || 'chưa có dữ liệu'}`);
  }
  if (!out.length) return null;
  const d0 = new Date(t + 'T00:00:00Z');
  return [`@${m.login} — **FUDII Daily Briefing** · ${WEEKDAY[d0.getUTCDay()]} ${fmtDate(t)}`, '', ...out, '',
    `_Tạo lúc ${nowHM()} (lịch 07:30 giờ Việt Nam; GitHub Actions có thể chạy trễ vài phút). Trong Claude Code, hỏi: "Hôm nay tôi cần làm những gì?"_`].join('\n');
}

export async function briefing(o = {}) {
  const cfg = config(), t = today(), b = { enabled: true, days: [0, 1, 2, 3, 4, 5, 6], ...cfg.briefing };
  const force = !!o.force, dryRun = !!(o['dry-run'] || process.env.FCDF_DRY_RUN === 'true');
  if (!b.enabled && !force) return console.log('Bản tin đang tắt (team.json → briefing.enabled = false).'), 0;
  if (!b.days.includes(new Date(t + 'T00:00:00Z').getUTCDay()) && !force) return console.log(`Hôm nay ${fmtDate(t)} không nằm trong ngày gửi bản tin (team.json → briefing.days).`), 0;
  if (!cfg.members.length) return console.log('team.json chưa có thành viên — không có ai để gửi bản tin.'), 0;
  const since = plusDays(t, -1), only = o.member || process.env.FCDF_ONLY || null;
  const [issues, prs, merged] = await Promise.all([
    gh(['issue', 'list', '--state', 'open', '--limit', '500', '--json', 'number,title,body,assignees,labels,author,createdAt,updatedAt,blockedBy']),
    gh(['pr', 'list', '--state', 'open', '--limit', '100', '--json', 'number,title,author,isDraft,reviewDecision,reviewRequests,updatedAt']),
    gh(['pr', 'list', '--state', 'merged', '--search', `merged:>=${since}`, '--limit', '50', '--json', 'number,title,author,mergedAt,files']),
  ]);
  const leads = techLeads(cfg);
  const perm = process.env.GITHUB_ACTIONS ? 'WRITE' : (await me(load())).permission; // Actions token: issues:write
  const data = { tasks: issues.filter(i => !isInboxIssue(i)), prs, merged, t, cfg, sync: leads.length ? await syncStatus(since, cfg) : {} };
  let sent = 0;
  for (const m of cfg.members.filter(x => x.briefing !== false && (!only || x.login === only))) {
    const text = briefingFor(m, data, leads.includes(m.login));
    if (!text) { console.log(`@${m.login}: không có mục nào — không gửi.`); continue; }
    if (dryRun) { console.log(`----- @${m.login} (xem trước, CHƯA gửi) -----\n${text}`); continue; }
    const n = await ensureInboxIssue(m.login, perm);
    const r = await postOnce(n, `${text}\n${BRIEF_MARK(t)}`, BRIEF_MARK(t));
    console.log(`@${m.login}: ${r === 'exists' ? `đã có bản tin hôm nay trong #${n} — bỏ qua (chống trùng)` : `đã gửi vào #${n}`}`);
    if (r !== 'exists') sent++;
  }
  console.log(`Bản tin ${fmtDate(t)}: ${dryRun ? 'chế độ xem trước' : `đã gửi ${sent}`} · thực chạy lúc ${nowHM()}.`);
  return 0;
}

// ---------------- 17:00 local auto-sync ----------------
const lockFile = () => path.join(cacheDir(), 'sync.lock');
function acquireLock() {
  const f = lockFile();
  fs.mkdirSync(path.dirname(f), { recursive: true });
  try { fs.writeFileSync(f, JSON.stringify({ pid: process.pid, at: Date.now() }), { flag: 'wx' }); return true; } catch (e) {
    if (e.code !== 'EEXIST') throw e;
    let old = {};
    try { old = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { /* unreadable lock = stale */ }
    if (Date.now() - (old.at || 0) < 30 * 6e4) return false;
    fs.rmSync(f, { force: true });
    return acquireLock();
  }
}
function logRun(rec) {
  const f = path.join(cacheDir(), 'logs', 'sync.log');
  fs.mkdirSync(path.dirname(f), { recursive: true });
  try { if (fs.statSync(f).size > 1e6) fs.renameSync(f, f + '.1'); } catch { /* first run */ }
  fs.appendFileSync(f, JSON.stringify(rec) + '\n');
}
export function recentRuns(n = 5) {
  try { return fs.readFileSync(path.join(cacheDir(), 'logs', 'sync.log'), 'utf8').trim().split('\n').slice(-n).map(l => JSON.parse(l)); } catch { return []; }
}
function worktrees() {
  return (git(['worktree', 'list', '--porcelain'], { soft: true }) || '').split(/\n\s*\n/).map(b => ({
    path: (b.match(/^worktree (.+)$/m) || [])[1], branch: (b.match(/^branch refs\/heads\/(.+)$/m) || [])[1] || null, bare: /^bare$/m.test(b),
  })).filter(w => w.path && !w.bare);
}
function changedFiles(cwd) {
  const parts = (git(['status', '--porcelain=v1', '-z', '--untracked-files=all'], { cwd, soft: true }) || '').split('\0');
  const files = [];
  for (let i = 0; i < parts.length; i++) {
    const e = parts[i];
    if (!e) continue;
    files.push(e.slice(3));
    if (e[0] === 'R' || e[0] === 'C') files.push(parts[++i]); // rename: commit both old and new path
  }
  return [...new Set(files.filter(Boolean))];
}
function busy(cwd) {
  const gd = git(['rev-parse', '--absolute-git-dir'], { cwd, soft: true });
  if (!gd) return 'không đọc được thư mục .git';
  for (const [f, why] of [['MERGE_HEAD', 'đang merge dở'], ['rebase-merge', 'đang rebase dở'], ['rebase-apply', 'đang rebase dở'], ['CHERRY_PICK_HEAD', 'đang cherry-pick dở'], ['REVERT_HEAD', 'đang revert dở'], ['BISECT_LOG', 'đang bisect'], ['index.lock', 'có tiến trình Git khác đang chạy (index.lock)']])
    if (fs.existsSync(path.join(gd, f))) return why;
  return null;
}
function quickChecks(cwd, files, cfg) {
  const res = [];
  for (const f of files) {
    const p = path.join(cwd, f);
    if (!fs.existsSync(p)) continue;
    if (/\.(m?js|cjs)$/i.test(f)) { const r = spawnSync(process.execPath, ['--check', p], { encoding: 'utf8', timeout: 30000, windowsHide: true }); res.push([f, r.status === 0, (r.stderr || '').split('\n').find(l => /Error/.test(l))]); }
    else if (/\.json$/i.test(f)) { try { JSON.parse(fs.readFileSync(p, 'utf8')); res.push([f, true]); } catch (e) { res.push([f, false, e.message]); } }
  }
  if (cfg.sync?.quickCheck) { // command reviewed via team.json (framework module, Technical Lead)
    const r = spawnSync(cfg.sync.quickCheck, { cwd, shell: true, encoding: 'utf8', timeout: 5 * 60e3, windowsHide: true });
    res.push([cfg.sync.quickCheck, r.status === 0, `${r.stdout || ''}${r.stderr || ''}`.trim().split('\n').slice(-2).join(' / ')]);
  }
  if (!res.length) return { result: 'NOT RUN', detail: 'không có file kiểm tra nhanh được (js/json) và chưa cấu hình sync.quickCheck' };
  const bad = res.filter(x => !x[1]);
  return { result: bad.length ? 'FAIL' : 'PASS', detail: bad.length ? bad.slice(0, 3).map(x => `${x[0]}: ${L.clean(x[2] || 'lỗi', 120)}`).join('; ') : `${res.length} kiểm tra đạt` };
}
function push(cwd, branch) {
  let err = '';
  for (let i = 0; i < 3; i++) { // bounded retry for network hiccups; never --force
    try { git(['push', '-u', 'origin', branch], { cwd, timeout: 180000 }); return null; } catch (e) {
      err = e.message;
      if (/rejected|non-fast-forward|fetch first|protected|denied|403/i.test(err)) break;
      if (i < 2) sleep(process.env.FCDF_NOW ? 10 : (i + 1) * 5000);
    }
  }
  return err;
}

async function syncWorktree(w, ctx) {
  const { cfg, st, base, dryRun, date, hm, login } = ctx;
  const n = L.issueFromBranch(w.branch), rec = { branch: w.branch || '(detached)', issue: n };
  const files = changedFiles(w.path);
  if (!w.branch || !n || cfg.protectedBranches.some(p => L.matchPath(p, w.branch))) {
    return files.length ? { ...rec, status: 'stopped', reason: `${files.length} thay đổi trên nhánh "${rec.branch}" không gắn với nhiệm vụ nào — không tự đồng bộ. Mở Claude Code và nói "lưu việc đang làm".` } : null;
  }
  const why = busy(w.path);
  if (why) return { ...rec, status: 'stopped', reason: `Git ${why} — không đụng vào; hãy hoàn tất thao tác đó trước.` };
  git(['fetch', 'origin', `+refs/heads/${w.branch}:refs/remotes/origin/${w.branch}`], { cwd: w.path, soft: true, timeout: 90000 }); // absent remote branch → no-op
  const has = r => git(['rev-parse', '--verify', '--quiet', r], { cwd: w.path, soft: true }) !== null;
  const cnt = r => Number(git(['rev-list', '--count', r], { cwd: w.path, soft: true }) || 0);
  const remote = has(`refs/remotes/origin/${w.branch}`), baseRef = has(`refs/remotes/origin/${base}`) ? `origin/${base}` : null;
  const outRange = remote ? `origin/${w.branch}..HEAD` : baseRef ? `${baseRef}..HEAD` : 'HEAD';
  const ahead = cnt(outRange), behind = remote ? cnt(`HEAD..origin/${w.branch}`) : 0;
  const generated = files.filter(L.isGenerated), cand = files.filter(f => !L.isGenerated(f));
  if (!cand.length && !ahead) return { ...rec, status: 'nochange' };
  if (behind) return { ...rec, status: 'stopped', reason: `Nhánh trên GitHub có ${behind} commit mà máy này chưa có (phân kỳ) — không tự gộp. Mở Claude Code và nói "đồng bộ nhánh nhiệm vụ #${n}".` };
  let issue = null;
  try { issue = await gh(['issue', 'view', String(n), '--json', 'number,title,labels,state,url']); } catch (e) { if (['offline', 'auth', 'ratelimit'].includes(e.kind)) throw e; }
  const labels = (issue?.labels || []).map(l => l.name), mod = L.labelValue(issue?.labels || [], 'module');
  const scope = st.tasks?.[w.branch]?.scope?.length ? st.tasks[w.branch].scope : cfg.modules[mod]?.paths || [];
  const blockers = [];
  for (const f of cand) {
    if (L.isSecretFile(f)) { blockers.push(`${f}: file bí mật (.env/khóa)`); continue; }
    try { const p = path.join(w.path, f), s = fs.statSync(p); if (s.isFile() && s.size < 5e6) { const h = L.scanText(fs.readFileSync(p, 'utf8'), f); if (h.length) blockers.push(`${f}:${h[0].line} có thể là secret (${h[0].rule})`); } } catch { /* deleted file */ }
    const sensitive = L.matchAny(cfg.sensitivePaths, f) || Object.values(cfg.modules).some(x => x.risk === 'high' && L.matchAny(x.paths, f));
    if (sensitive && !labels.includes('scope:approved')) blockers.push(`${f}: vùng nhạy cảm, nhiệm vụ chưa được duyệt phạm vi (scope:approved)`);
    else if (!sensitive && scope.length && !L.matchAny(scope, f)) blockers.push(`${f}: ngoài phạm vi nhiệm vụ (${scope.join(', ')})`);
  }
  if (ahead) for (const x of L.scanDiff(git(['diff', outRange], { cwd: w.path, soft: true }) || '').slice(0, 3)) blockers.push(`${x.file}:${x.line} có thể là secret trong commit chưa đẩy (${x.rule})`);
  if (issue && issue.state !== 'OPEN') blockers.push(`nhiệm vụ #${n} đã đóng`);
  if (blockers.length) return { ...rec, status: 'stopped', reason: 'Dừng để an toàn, không commit/đẩy: ' + blockers.slice(0, 5).join('; ') + (blockers.length > 5 ? '…' : '') };
  const quick = cand.length ? quickChecks(w.path, cand, cfg) : { result: 'NOT RUN', detail: 'không có file mới cần commit' };
  if (dryRun) return { ...rec, status: 'plan', reason: `Sẽ commit ${cand.length} file${cand.length ? ` (${cand.slice(0, 5).join(', ')}${cand.length > 5 ? '…' : ''})` : ''}, đẩy ${ahead + (cand.length ? 1 : 0)} commit lên nhánh ${w.branch}; kiểm tra nhanh: ${quick.result}${generated.length ? `; bỏ qua ${generated.length} file sinh tự động` : ''}.` };
  if (cand.length) {
    const list = tmpFile(cand.join('\0'));
    try {
      git(['add', `--pathspec-from-file=${list}`, '--pathspec-file-nul'], { cwd: w.path });
      git(['commit', '-m', `wip(#${n}): checkpoint tự động ${fmtDate(date)} ${hm}`, '-m', `FCDF auto-sync · kiểm tra nhanh: ${quick.result}${quick.result === 'FAIL' ? ' — chưa sẵn sàng review' : ''}`, `--pathspec-from-file=${list}`, '--pathspec-file-nul'], { cwd: w.path });
    } catch (e) { return { ...rec, status: 'failed', reason: `Không tạo được commit checkpoint: ${L.clean(e.message, 200)}` }; }
  }
  const perr = push(w.path, w.branch);
  if (perr) return { ...rec, status: 'failed', retry: !/rejected|non-fast-forward|protected|denied|403/i.test(perr), reason: `Không đẩy được lên GitHub (code vẫn an toàn trên máy): ${L.clean(perr, 200)}` };
  const sha = git(['rev-parse', '--short', 'HEAD'], { cwd: w.path, soft: true });
  const r = { ...rec, status: 'ok', commit: sha, files: cand.length, pushed: ahead + (cand.length ? 1 : 0), quick: quick.result };
  try {
    const list = await gh(['pr', 'list', '--head', w.branch, '--state', 'open', '--json', 'number,isDraft,url']);
    if (list.length) r.pr = { n: list[0].number, draft: list[0].isDraft };
    else if (cfg.sync?.draftPr !== false) {
      const body = `## Related Issue\nRefs #${n}\n\n## Changes\nCheckpoint tự động (FCDF auto-sync) — công việc **đang dở**.\n\n## Test Results\n| Kiểm tra | Kết quả | Bằng chứng |\n|---|---|---|\n| Kiểm tra nhanh lúc đồng bộ | ${quick.result} | ${quick.detail.replace(/\|/g, '/')} |\n\n## Remaining Limitations\nPR nháp do máy tạo lúc ${hm} ${fmtDate(date)}. **Chưa sẵn sàng review** — người phụ trách hoàn thành, kiểm thử rồi chuyển sang Ready (nói với Claude: "kiểm tra và gửi công việc để review").\n`;
      const url = await gh(['pr', 'create', '--draft', '--base', base, '--head', w.branch, '--title', `[WIP] #${n} ${L.clean(issue?.title || w.branch, 70)}`, '--body-file', tmpFile(body)], { json: false });
      r.pr = { n: Number((url.match(/\/pull\/(\d+)/) || [])[1]), draft: true, created: true };
    }
  } catch (e) { r.note = `chưa tạo/kiểm tra được PR: ${e.message}`; }
  const mark = SYNC_MARK(`${date}:${w.branch}`);
  const text = [`🔄 **Đồng bộ tự động** · ${fmtDate(date)} lúc ${hm}`,
    `- Nhánh \`${w.branch}\` · commit \`${sha}\` · đã đẩy ${r.pushed} commit lên GitHub`,
    cand.length ? `- File thay đổi (${cand.length}): ${cand.slice(0, 8).map(f => '`' + f + '`').join(', ')}${cand.length > 8 ? '…' : ''}` : '',
    `- Kiểm tra nhanh: **${quick.result}** — ${quick.detail}`,
    r.pr ? `- PR #${r.pr.n}${r.pr.draft ? ' (nháp)' : ''}${r.pr.created ? ' — vừa tạo' : ''}` : '',
    generated.length ? `- Bỏ qua ${generated.length} file sinh tự động (build/log/cache)` : '',
    quick.result === 'FAIL' ? '- ⚠ Chưa đạt kiểm tra nhanh → giữ nháp, chưa gửi review.' : '',
    '- Trạng thái nhiệm vụ không đổi: chỉ Done khi PR được merge và đạt tiêu chí nghiệm thu.', mark].filter(Boolean).join('\n');
  try { await upsertMine(n, text, mark, login); } catch (e) { r.note = [r.note, `chưa ghi được tiến độ vào issue: ${e.message}`].filter(Boolean).join('; '); }
  return r;
}

function notify(title, text) {
  if (process.env.FCDF_NO_NOTIFY) return;
  const env = { ...process.env, FCDF_NT: title, FCDF_NB: L.clean(text, 250) };
  try {
    if (process.platform === 'win32') spawnSync('powershell', ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-Command', "Add-Type -AssemblyName System.Windows.Forms; $n = New-Object System.Windows.Forms.NotifyIcon; $n.Icon = [System.Drawing.SystemIcons]::Information; $n.Visible = $true; $n.ShowBalloonTip(10000, $env:FCDF_NT, $env:FCDF_NB, 'Info'); Start-Sleep -Seconds 8; $n.Dispose()"], { env, timeout: 20000, windowsHide: true });
    else if (process.platform === 'darwin') spawnSync('osascript', ['-e', 'display notification (system attribute "FCDF_NB") with title (system attribute "FCDF_NT")'], { env, timeout: 10000 });
    else spawnSync('notify-send', [title, env.FCDF_NB], { timeout: 10000 });
  } catch { /* desktop notification is best effort */ }
}
const ICON = { ok: '✅', nochange: '·', stopped: '⚠', failed: '❌', plan: '→' };
const wtLine = w => `- \`${w.branch}\`${w.issue ? ` (#${w.issue})` : ''}: ${ICON[w.status]} ${w.status === 'ok' ? `commit ${w.commit}, ${w.files} file, kiểm tra nhanh ${w.quick}${w.pr ? `, PR #${w.pr.n}${w.pr.draft ? ' (nháp)' : ''}` : ''}${w.note ? ` — ${w.note}` : ''}` : w.status === 'nochange' ? 'không có thay đổi' : w.reason}`;

export async function syncRun(o = {}) {
  const cfg = config(), st = load(), date = today(), hm = nowHM(), dryRun = !!o['dry-run'];
  const slotTime = st.schedule?.time || '17:00', slot = o.scheduled ? L.lastSlot(date, hm, slotTime) : date;
  if (o.scheduled) {
    if (!st.schedule) return console.log('Repository này chưa đăng ký lịch tự động — bỏ qua.'), 0;
    if (slot < st.schedule.firstSlot) return console.log(`Chưa tới mốc đồng bộ đầu tiên (${fmtDate(st.schedule.firstSlot)} ${slotTime}).`), 0;
    if (st.lastScheduled?.slot === slot && st.lastScheduled.done) return console.log(`Đã đồng bộ cho mốc ${slotTime} ${fmtDate(slot)} — không chạy lại.`), 0;
  }
  if (!acquireLock()) return console.log('Đang có một lần đồng bộ khác chạy trên repository này — bỏ qua để tránh xung đột.'), 0;
  const rec = { runId: `${date}T${hm.replace(':', '')}-${crypto.randomBytes(3).toString('hex')}`, slot, at: new Date(now()).toISOString(), scheduled: !!o.scheduled, dryRun, worktrees: [] };
  let status, login = null;
  try {
    if (!isRepo() || !hasRemote()) throw new Refused('Thư mục không phải git repository có remote origin.');
    const m = await me(st, { fresh: true });
    login = m.login;
    if (git(['fetch', 'origin', cfg.baseBranch], { soft: true, timeout: 120000 }) === null) throw Object.assign(new Error('Không tải được dữ liệu từ GitHub (git fetch) — có thể mất mạng.'), { kind: 'offline' });
    const ctx = { cfg, st, base: cfg.baseBranch, dryRun, date, hm, login };
    for (const w of worktrees()) {
      const r = await syncWorktree(w, ctx).catch(e => { if (['offline', 'auth'].includes(e.kind)) throw e; return { branch: w.branch, issue: L.issueFromBranch(w.branch), status: 'failed', reason: e.message }; });
      if (r) rec.worktrees.push(r);
    }
    const s = rec.worktrees.map(w => w.status);
    status = dryRun ? 'plan' : s.includes('failed') ? 'failed' : s.includes('stopped') ? 'stopped' : s.includes('ok') ? 'ok' : 'nochange';
  } catch (e) {
    status = e.kind === 'offline' ? 'offline' : e.kind === 'auth' ? 'auth' : 'failed';
    rec.error = e.message;
  } finally { fs.rmSync(lockFile(), { force: true }); }
  rec.status = status;
  const head = { ok: 'Đã đồng bộ công việc lên GitHub', nochange: 'Không có thay đổi cần đồng bộ', stopped: 'Đồng bộ dừng ở một số nhánh để an toàn', failed: 'Đồng bộ thất bại', offline: 'Chưa đồng bộ được: mất kết nối GitHub — sẽ thử lại', auth: 'Chưa đồng bộ được: đăng nhập GitHub đã hết hạn — chạy: gh auth login --web', plan: 'Xem trước (chưa thay đổi gì)' }[status];
  const lines = rec.worktrees.map(wtLine);
  console.log(`FUDII AUTO-SYNC · ${fmtDate(date)} ${hm}${o.scheduled ? ` (mốc ${slotTime} ${fmtDate(slot)})` : ''} · ${head}${rec.error ? `\n${rec.error}` : ''}${lines.length ? '\n' + lines.join('\n') : ''}`);
  if (!dryRun) {
    if (login && !['offline', 'auth'].includes(status)) { // record for the Technical Lead report; failures here never undo the sync
      try {
        const n = await ensureInboxIssue(login, st.me?.permission || 'READ');
        await upsertMine(n, [`🕔 **Đồng bộ ${slotTime}** · ${fmtDate(slot)} (thực chạy ${hm})`, `Trạng thái: ${status}`, ...(lines.length ? lines : ['- Không có thay đổi cần đồng bộ.']), SYNC_MARK(slot)].join('\n'), SYNC_MARK(slot), login);
      } catch (e) { rec.reportError = e.message; }
    }
    const retry = ['offline', 'auth'].includes(status) || rec.worktrees.some(w => w.retry);
    st.lastSync = { slot, at: now(), status, summary: L.clean(`${head}${lines.length ? ': ' + rec.worktrees.map(w => `${w.branch} ${ICON[w.status]}`).join(', ') : ''}`, 200) };
    if (o.scheduled) st.lastScheduled = { slot, done: !retry }; // a manual sync never counts as the 17:00 run
    save(st);
    logRun(rec);
    if (o.scheduled || status !== 'nochange') notify('FUDII — đồng bộ công việc', st.lastSync.summary);
  }
  return { offline: 75, auth: 75, failed: 1 }[status] || 0;
}

// ---------------- OS scheduler ----------------
const pid8 = s => crypto.createHash('sha1').update(path.resolve(s).toLowerCase()).digest('hex').slice(0, 8);
function def(time) {
  const id = pid8(ROOT), home = process.env.FCDF_SCHED_HOME || os.homedir();
  return { id, time, node: process.execPath, script: path.join(CFG_ROOT, 'scripts', 'development', 'fcdf.mjs'), cwd: ROOT, home,
    win: `FUDII-AutoSync-${id}`, mac: `vn.fudii.autosync.${id}`, linux: `fudii-autosync-${id}`, platform: process.env.FCDF_SCHED_PLATFORM || process.platform };
}
function osRun(cmd, args) {
  const fake = process.env.FCDF_SCHED_CMD; // test double; never touches the real scheduler
  const r = fake ? spawnSync(process.execPath, [fake, cmd, ...args], { encoding: 'utf8' }) : spawnSync(cmd, args, { encoding: 'utf8', windowsHide: true, timeout: 60000 });
  return { ok: r.status === 0, out: `${r.stdout || ''}${r.stderr || ''}`.trim() || (r.error ? r.error.message : '') };
}
const must = (r, what) => { if (!r.ok) throw new Error(`${what}: ${L.clean(r.out, 300)}`); return r; };
const uid = () => (process.getuid ? process.getuid() : 501);
const SCHED = {
  win32: {
    install(d) {
      const f = path.join(cacheDir(), 'autosync-task.xml');
      fs.writeFileSync(f, '﻿' + L.windowsTaskXml({ ...d, user: `${process.env.USERDOMAIN || os.hostname()}\\${os.userInfo().username}` }), 'utf16le');
      must(osRun('schtasks', ['/Create', '/TN', d.win, '/XML', f, '/F']), 'Không tạo được tác vụ Task Scheduler');
    },
    remove: d => osRun('schtasks', ['/Delete', '/TN', d.win, '/F']),
    enable: (d, on) => must(osRun('schtasks', ['/Change', '/TN', d.win, on ? '/ENABLE' : '/DISABLE']), 'Không đổi được trạng thái tác vụ'),
    query(d) {
      const r = osRun('powershell', ['-NoProfile', '-NonInteractive', '-Command', `$t = Get-ScheduledTask -TaskName '${d.win}' -ErrorAction SilentlyContinue; if (-not $t) { exit 3 }; $i = $t | Get-ScheduledTaskInfo; [pscustomobject]@{ state = $t.State.ToString(); next = [string]::Format('{0:yyyy-MM-dd HH:mm}', $i.NextRunTime); last = [string]::Format('{0:yyyy-MM-dd HH:mm}', $i.LastRunTime); result = $i.LastTaskResult } | ConvertTo-Json -Compress`]);
      if (!r.ok) return null;
      try { const j = JSON.parse(r.out); return `Task Scheduler "${d.win}": ${j.state === 'Disabled' ? 'TẠM DỪNG' : 'đang bật'} · lần tới ${j.next || '—'} · lần trước ${j.last || '—'} (mã ${j.result})`; } catch { return `Task Scheduler "${d.win}": ${r.out}`; }
    },
  },
  darwin: {
    file: d => path.join(d.home, 'Library', 'LaunchAgents', `${d.mac}.plist`),
    install(d) {
      fs.mkdirSync(path.dirname(this.file(d)), { recursive: true });
      fs.writeFileSync(this.file(d), L.launchdPlist({ label: d.mac, node: d.node, script: d.script, cwd: d.cwd, time: d.time, log: path.join(cacheDir(), 'logs', 'launchd.log') }));
      osRun('launchctl', ['bootout', `gui/${uid()}/${d.mac}`]);
      must(osRun('launchctl', ['bootstrap', `gui/${uid()}`, this.file(d)]), 'Không nạp được launchd agent');
    },
    remove(d) { osRun('launchctl', ['bootout', `gui/${uid()}/${d.mac}`]); fs.rmSync(this.file(d), { force: true }); return { ok: true }; },
    enable(d, on) { if (on) must(osRun('launchctl', ['bootstrap', `gui/${uid()}`, this.file(d)]), 'Không nạp lại được launchd agent'); else osRun('launchctl', ['bootout', `gui/${uid()}/${d.mac}`]); },
    query(d) { if (!fs.existsSync(this.file(d))) return null; return `launchd "${d.mac}": ${osRun('launchctl', ['print', `gui/${uid()}/${d.mac}`]).ok ? 'đang bật' : 'TẠM DỪNG'} · ${this.file(d)}`; },
  },
  linux: {
    dir: d => path.join(d.home, '.config', 'systemd', 'user'),
    install(d) {
      const u = L.systemdUnits({ name: d.linux, node: d.node, script: d.script, cwd: d.cwd, time: d.time });
      fs.mkdirSync(this.dir(d), { recursive: true });
      fs.writeFileSync(path.join(this.dir(d), `${d.linux}.service`), u.service);
      fs.writeFileSync(path.join(this.dir(d), `${d.linux}.timer`), u.timer);
      must(osRun('systemctl', ['--user', 'daemon-reload']), 'systemctl daemon-reload lỗi');
      must(osRun('systemctl', ['--user', 'enable', '--now', `${d.linux}.timer`]), 'Không bật được systemd timer');
    },
    remove(d) { osRun('systemctl', ['--user', 'disable', '--now', `${d.linux}.timer`]); for (const x of ['service', 'timer']) fs.rmSync(path.join(this.dir(d), `${d.linux}.${x}`), { force: true }); osRun('systemctl', ['--user', 'daemon-reload']); return { ok: true }; },
    enable: (d, on) => must(osRun('systemctl', ['--user', on ? 'enable' : 'disable', '--now', `${d.linux}.timer`]), 'Không đổi được systemd timer'),
    query(d) { if (!fs.existsSync(path.join(this.dir(d), `${d.linux}.timer`))) return null; const r = osRun('systemctl', ['--user', 'is-enabled', `${d.linux}.timer`]); return `systemd timer "${d.linux}": ${r.out === 'enabled' ? 'đang bật' : 'TẠM DỪNG'}`; },
  },
};

export async function schedule(o) {
  const sub = o._[1] || 'status', st = load(), cur = st.schedule;
  const d = def(o.time || cur?.time || '17:00'), S = SCHED[d.platform];
  if (!S) throw new Refused(`Chưa hỗ trợ lịch tự động trên ${d.platform}.`);
  if (o.time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(o.time)) throw new Refused('Giờ không hợp lệ — dùng dạng HH:MM, ví dụ 17:00.', 2);
  const desc = `hằng ngày lúc ${d.time} (thử lại mỗi giờ tới 6 lần nếu mất mạng; máy tắt/ngủ thì chạy bù khi bật lại/đăng nhập)`;
  if (sub === 'install' || sub === 'configure') {
    if (sub === 'configure' && !cur) throw new Refused('Chưa cài lịch tự động. Dùng: schedule install [--time HH:MM]');
    if (!isRepo() || !hasRemote()) throw new Refused('Cần một git repository có remote origin.');
    if (o['dry-run']) return console.log(`Xem trước — sẽ đăng ký trên ${d.platform}: chạy "${d.node}" "${d.script}" sync --scheduled tại ${d.cwd}, ${desc}.\nKhông lưu token/mật khẩu; dùng đăng nhập GitHub (gh) sẵn có của bạn.`), 0;
    S.install(d);
    const t = today();
    st.schedule = { ...(cur || {}), time: d.time, platform: d.platform, id: d.id, installedAt: cur?.installedAt || now(), firstSlot: cur?.firstSlot || (nowHM() < d.time ? t : plusDays(t, 1)), paused: false };
    save(st);
    console.log(`✓ Đã ${cur ? 'cập nhật' : 'cài'} lịch đồng bộ tự động: ${desc}.\n  Chỉ đồng bộ các nhánh nhiệm vụ (<loại>/<số>-<tên>) của repository này; không bao giờ đẩy vào ${config().baseBranch}, không merge, không force push.\n  Xem: schedule status · Tạm dừng: schedule pause · Gỡ: schedule uninstall`);
    return 0;
  }
  if (sub === 'pause' || sub === 'resume') {
    if (!cur) throw new Refused('Chưa cài lịch tự động.');
    S.enable(d, sub === 'resume');
    st.schedule = { ...cur, paused: sub === 'pause' };
    save(st);
    return console.log(sub === 'pause' ? '✓ Đã tạm dừng đồng bộ tự động (nói "bật lại đồng bộ tự động" để chạy lại).' : `✓ Đã bật lại đồng bộ tự động ${desc}.`), 0;
  }
  if (sub === 'uninstall') {
    S.remove(d);
    delete st.schedule;
    save(st);
    return console.log('✓ Đã gỡ lịch đồng bộ tự động khỏi máy này (log cũ vẫn còn trong .git/fcdf/logs).'), 0;
  }
  if (sub === 'status') {
    const q = S.query(d), runs = recentRuns(3);
    console.log([`LỊCH TỰ ĐỘNG FUDII · máy này (${d.platform})`,
      cur ? `- Đồng bộ 17:00: đã cài, ${cur.paused ? 'TẠM DỪNG' : desc}` : '- Đồng bộ 17:00: CHƯA CÀI (nói "cài lịch đồng bộ tự động")',
      q ? `- ${q}` : cur ? '- ⚠ Không thấy tác vụ trong bộ lập lịch của hệ điều hành — chạy lại: schedule install' : '',
      st.lastSync ? `- Lần đồng bộ gần nhất: ${fmtDate(st.lastSync.slot)} · ${st.lastSync.summary}` : '- Chưa có lần đồng bộ nào.',
      ...runs.map(r => `  · ${r.at} [${r.runId}] ${r.status}${r.error ? ' — ' + L.clean(r.error, 80) : ''}`),
      '- Bản tin 07:30: chạy trên GitHub Actions (workflow "FCDF daily"), không cần bật máy.'].filter(Boolean).join('\n'));
    return 0;
  }
  throw new Refused('Dùng: schedule <install|status|configure|pause|resume|uninstall> [--time HH:MM] [--dry-run]', 2);
}
