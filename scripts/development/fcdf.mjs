#!/usr/bin/env node
// FCDF — FUDII Collaborative Development Framework CLI. Zero dependencies, Node >= 20.
// GitHub is the shared source of truth; this CLI only reads/writes GitHub via `gh` and guards local git.
// Usage: node scripts/development/fcdf.mjs help
import { execFileSync, execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import * as L from './lib.mjs';

import { CFG_ROOT, ROOT, PERM, setGhTimeout, Refused, git, isRepo, currentBranch, dirtyFiles, refExists, hasRemote, config, techLeads, cacheDir, load, save, tmpFile, gh, me, fmtTime, fmtDate, today, now, nowHM, ago, DATA_NOTE, issueLine, projectSync, setStatus, bodyArg, isInboxIssue } from './core.mjs';
import { briefing, syncRun, schedule, syncStatus, SYNC_LABEL } from './automation.mjs';


// ---------------- inbox ----------------
async function fetchInbox(st) {
  const m = await me(st), cfg = config();
  const since = new Date(Date.now() - 2 * 864e5).toISOString().slice(0, 10);
  const lead = techLeads(cfg).includes(m.login);
  const [mine, mentions, reviews, myPrs, merged, open, scope] = await Promise.all([
    gh(['issue', 'list', '--assignee', m.login, '--state', 'open', '--limit', '50', '--json', 'number,title,labels,updatedAt,author,body,blockedBy,url']),
    gh(['issue', 'list', '--mention', m.login, '--state', 'open', '--limit', '20', '--json', 'number,title,updatedAt,author,assignees,labels,url']),
    gh(['pr', 'list', '--search', `review-requested:${m.login}`, '--limit', '20', '--json', 'number,title,author,updatedAt,url,isDraft']),
    gh(['pr', 'list', '--author', m.login, '--limit', '20', '--json', 'number,title,reviewDecision,updatedAt,isDraft,url,headRefName']),
    gh(['pr', 'list', '--state', 'merged', '--search', `merged:>=${since}`, '--limit', '30', '--json', 'number,title,author,mergedAt,files,url']),
    gh(['pr', 'list', '--state', 'open', '--limit', '50', '--json', 'number,title,author,files,isDraft,reviewDecision']),
    lead ? gh(['issue', 'list', '--state', 'open', '--label', 'risk:high', '--limit', '30', '--json', 'number,title,labels']) : [],
  ]);
  const tasks = mine.filter(i => !isInboxIssue(i)).map(i => ({ n: i.number, title: i.title, status: L.statusOf({ ...i, state: 'OPEN', assignees: [m.login] }), module: L.labelValue(i.labels, 'module'), due: L.parseDeadline(i.body), by: i.author?.login, updatedAt: i.updatedAt, blockedBy: L.nodes(i.blockedBy).map(b => ({ n: b.number, state: b.state })) }));
  const declared = n => Object.values(st.tasks || {}).find(v => v.n === n)?.scope;
  const myPaths = tasks.filter(t => t.status === 'in-progress').flatMap(t => declared(t.n)?.length ? declared(t.n) : cfg.modules[t.module]?.paths || []);
  const touches = p => (p.files || []).map(f => f.path).filter(f => L.matchAny(myPaths, f));
  return {
    at: Date.now(), login: m.login, tasks,
    mentions: mentions.filter(i => !isInboxIssue(i) && !(i.assignees || []).some(a => a.login === m.login)).map(i => ({ n: i.number, title: i.title, by: i.author?.login, updatedAt: i.updatedAt })),
    reviews: reviews.filter(p => !p.isDraft).map(p => ({ n: p.number, title: p.title, by: p.author?.login, updatedAt: p.updatedAt })),
    changes: myPrs.filter(p => p.reviewDecision === 'CHANGES_REQUESTED').map(p => ({ n: p.number, title: p.title, updatedAt: p.updatedAt })),
    related: merged.filter(p => p.author?.login !== m.login && touches(p).length).map(p => ({ n: p.number, title: p.title, by: p.author?.login })),
    conflicts: open.filter(p => p.author?.login !== m.login && touches(p).length).map(p => ({ n: p.number, title: p.title, by: p.author?.login, files: touches(p).slice(0, 3) })),
    approvals: lead ? [...scope.filter(i => !(i.labels || []).some(l => l.name === 'scope:approved')).map(i => ({ n: i.number, title: i.title, kind: 'scope' })),
      ...open.filter(p => !p.isDraft && p.reviewDecision === 'APPROVED').map(p => ({ n: p.number, title: p.title, kind: 'merge' }))] : [],
  };
}
async function getInbox(st, { refresh = false } = {}) {
  const ttl = config().cacheTtlMinutes * 6e4, c = st.inbox;
  if (!refresh && c && Date.now() - c.at < ttl) return { d: c, cached: true };
  try { const d = await fetchInbox(st); st.inbox = d; save(st); return { d }; }
  catch (e) { if (c) return { d: c, stale: true, reason: e.message }; throw e; }
}
const inboxKeys = d => [...d.tasks.map(i => `t${i.n}@${i.updatedAt}`), ...d.mentions.map(i => `m${i.n}@${i.updatedAt}`), ...d.reviews.map(i => `r${i.n}`), ...d.changes.map(i => `c${i.n}@${i.updatedAt}`), ...d.related.map(i => `x${i.n}`), ...(d.conflicts || []).map(i => `k${i.n}`), ...(d.approvals || []).map(i => `a${i.kind}${i.n}`)];
function renderInbox(d, { stale, reason, seen = new Set(), max = 5 } = {}) {
  const NEW = k => (seen.has(k) ? '' : ' [MỚI]');
  const t = today();
  const unblocked = d.tasks.filter(i => i.status === 'blocked' && i.blockedBy.length && i.blockedBy.every(b => b.state === 'CLOSED'));
  const fresh = d.tasks.filter(i => !seen.has(`t${i.n}@${i.updatedAt}`)).length;
  const out = [`FUDII — HỘP THƯ CỦA @${d.login} · đồng bộ ${fmtTime(d.at)}${stale ? ` · ⚠ DỮ LIỆU CŨ, chưa đồng bộ được: ${reason}` : ''}`];
  const sum = [`${d.tasks.length} nhiệm vụ đang mở${fresh ? ` (${fresh} mới/cập nhật)` : ''}`, d.mentions.length && `${d.mentions.length} lượt nhắc tên/nhờ hỗ trợ`, d.reviews.length && `${d.reviews.length} PR chờ bạn review`, d.changes.length && `${d.changes.length} PR của bạn cần chỉnh sửa`, unblocked.length && `${unblocked.length} việc hết bị chặn`, (d.conflicts || []).length && `${d.conflicts.length} PR của người khác chạm phạm vi bạn đang làm`, (d.approvals || []).length && `${d.approvals.length} việc chờ bạn duyệt`].filter(Boolean);
  out.push('Bạn có: ' + sum.join(' · '));
  const sec = (title, arr, fn) => { if (arr.length) { out.push(title); arr.slice(0, max).forEach(x => out.push('  ' + fn(x))); if (arr.length > max) out.push(`  … và ${arr.length - max} mục khác`); } };
  sec('Nhiệm vụ của bạn:', d.tasks, i => `${issueLine(i)}${NEW(`t${i.n}@${i.updatedAt}`)} — ${L.STATUS_NAME[i.status] || i.status}${i.due ? ` · hạn ${fmtDate(i.due)}${i.due < t ? ' (QUÁ HẠN)' : i.due === t ? ' (HÔM NAY)' : ''}` : ''}${i.by ? ` · người giao @${i.by}` : ''}${i.blockedBy.some(b => b.state !== 'CLOSED') ? ` · chờ ${i.blockedBy.filter(b => b.state !== 'CLOSED').map(b => '#' + b.n).join(', ')}` : ''}`);
  sec('Được nhắc tên / nhờ hỗ trợ:', d.mentions, i => `${issueLine(i)}${NEW(`m${i.n}@${i.updatedAt}`)} — từ @${i.by}`);
  sec('Pull Request chờ bạn review:', d.reviews, i => `PR ${issueLine(i)}${NEW(`r${i.n}`)} — của @${i.by}`);
  sec('Pull Request của bạn cần chỉnh sửa:', d.changes, i => `PR ${issueLine(i)}${NEW(`c${i.n}@${i.updatedAt}`)}`);
  sec('Có thể tiếp tục (phụ thuộc đã xong):', unblocked, i => issueLine(i));
  sec('Thay đổi mới liên quan module bạn đang làm:', d.related, i => `PR ${issueLine(i)} — @${i.by} (đã merge)`);
  sec('⚠ Có thể xung đột với đồng nghiệp (PR đang mở cùng phạm vi):', d.conflicts || [], i => `PR ${issueLine(i)} — @${i.by} sửa ${i.files.join(', ')} → nên trao đổi thứ tự/phân chia trước`);
  sec('Chờ bạn duyệt (Technical Lead):', d.approvals || [], i => i.kind === 'scope' ? `${issueLine(i)} — việc rủi ro cao chờ duyệt phạm vi (gắn scope:approved)` : `PR ${issueLine(i)} — đã được approve, chờ quyết định merge`);
  const first = d.changes[0] ? `Xử lý góp ý PR #${d.changes[0].n}` : d.tasks.find(i => ['assigned', 'reopened'].includes(i.status)) ? `Bắt đầu nhiệm vụ #${d.tasks.find(i => ['assigned', 'reopened'].includes(i.status)).n}` : 'Hôm nay mọi người đang làm gì?';
  out.push(DATA_NOTE, `Bạn có thể nói: "${first}"`);
  return out.join('\n');
}
async function cmdInbox(o) {
  const st = load();
  const { d, stale, reason } = await getInbox(st, { refresh: !!o.refresh });
  console.log(renderInbox(d, { stale, reason, seen: new Set(st.seen || []), max: o.all ? 99 : 5 }));
  st.seen = inboxKeys(d); save(st);
}

// ---------------- team status / report ----------------
async function cmdStatus(o) {
  const st = load(), m = await me(st), cfg = config();
  const hours = o.hours ? Number(o.hours) : o._[0] === 'report' ? 24 : 0;
  const sinceDay = new Date(Date.now() - (hours || 24) * 36e5).toISOString().slice(0, 10);
  let [issues, prs, closed, merged] = await Promise.all([
    gh(['issue', 'list', '--state', 'open', '--limit', '300', '--json', 'number,title,assignees,labels,updatedAt,body,url,blockedBy']),
    gh(['pr', 'list', '--state', 'open', '--limit', '100', '--json', 'number,title,author,reviewDecision,isDraft,updatedAt,files,reviewRequests,url']),
    hours ? gh(['issue', 'list', '--state', 'closed', '--search', `closed:>=${sinceDay}`, '--limit', '50', '--json', 'number,title,assignees,closedAt,stateReason']) : [],
    hours ? gh(['pr', 'list', '--state', 'merged', '--search', `merged:>=${sinceDay}`, '--limit', '50', '--json', 'number,title,author,mergedAt,files']) : [],
  ]);
  issues = issues.filter(i => !isInboxIssue(i));
  const who = o.member ? String(o.member).replace(/^@/, '') : null, mod = o.module || null;
  if (mod && !cfg.modules[mod]) throw new Refused(`Module không có trong team.json: ${mod}. Hiện có: ${Object.keys(cfg.modules).join(', ')}`, 2);
  if (who || mod) { // "Minh đang làm gì?" / "Có ai đang sửa module X không?"
    const inMod = i => L.labelValue(i.labels, 'module') === mod;
    issues = issues.filter(i => (!who || (i.assignees || []).some(a => a.login === who)) && (!mod || inMod(i)));
    prs = prs.filter(p => (!who || p.author?.login === who) && (!mod || L.modulesOf((p.files || []).map(f => f.path), cfg.modules).includes(mod)));
  }
  const t = today(), name = l => { const x = cfg.members.find(mm => mm.login === l); return x ? `@${l} (${x.name})` : `@${l}`; };
  const out = [`FUDII — ${hours ? `BÁO CÁO ${hours}H` : 'TIẾN ĐỘ NHÓM'}${who ? ` · @${who}` : ''}${mod ? ` · module ${mod}` : ''} · ${m.repo} · đồng bộ ${fmtTime(Date.now())}`];
  const by = {};
  for (const i of issues) for (const a of i.assignees || []) (by[a.login] ||= []).push(i);
  out.push('Theo thành viên (dựa trên issue đang mở, không suy đoán ai đang online):');
  if (!Object.keys(by).length) out.push(who || mod ? '  (không có issue đang mở khớp bộ lọc)' : '  (chưa có issue nào được giao)');
  for (const [l, arr] of Object.entries(by)) {
    const g = s => arr.filter(i => L.statusOf({ ...i, state: 'OPEN' }) === s).map(i => '#' + i.number);
    const parts = [['đang làm', g('in-progress')], ['chờ làm', g('assigned')], ['mở lại', g('reopened')], ['bị chặn', g('blocked')], ['đang review', g('in-review')], ['cần sửa', g('changes-requested')], ['đã duyệt', g('approved')]].filter(([, v]) => v.length).map(([k, v]) => `${k} ${v.join(' ')}`);
    const last = arr.map(i => i.updatedAt).sort().pop();
    out.push(`  ${name(l)}: ${parts.join(' · ') || '—'} (cập nhật gần nhất ${ago(last)})`);
  }
  const blocked = issues.filter(i => L.statusOf({ ...i, state: 'OPEN' }) === 'blocked');
  if (blocked.length) out.push('Bị chặn: ' + blocked.map(i => `#${i.number}${L.nodes(i.blockedBy).length ? ` (chờ ${L.nodes(i.blockedBy).map(b => '#' + b.number).join(',')})` : ''}`).join(' · '));
  const overdue = issues.filter(i => { const d = L.parseDeadline(i.body); return d && d < t; });
  if (overdue.length) out.push('Quá hạn: ' + overdue.map(i => `#${i.number} hạn ${fmtDate(L.parseDeadline(i.body))} (${(i.assignees || []).map(a => '@' + a.login).join(',') || 'chưa giao'})`).join(' · '));
  const unassigned = issues.filter(i => !(i.assignees || []).length);
  if (unassigned.length) out.push('Chưa có người phụ trách: ' + unassigned.slice(0, 10).map(i => `#${i.number} ${L.clean(i.title, 50)}`).join(' · '));
  const waiting = prs.filter(p => !p.isDraft && p.reviewDecision !== 'APPROVED');
  if ((who || mod) && prs.length) out.push('PR đang mở: ' + prs.map(p => `#${p.number} ${L.clean(p.title, 50)} (@${p.author?.login}${p.isDraft ? ', nháp' : ''})`).join(' · '));
  if (waiting.length) out.push('PR chờ review: ' + waiting.map(p => `#${p.number} của @${p.author?.login} (${ago(p.updatedAt)}${(p.reviewRequests || []).length ? `, chờ ${p.reviewRequests.map(r => '@' + (r.login || r.slug || r.name)).join(',')}` : ''})`).join(' · '));
  const active = {}; // module -> people working on it (issues in progress + open PRs)
  for (const i of issues) { const mod = L.labelValue(i.labels, 'module'); if (mod && L.statusOf({ ...i, state: 'OPEN' }) === 'in-progress') for (const a of i.assignees || []) (active[mod] ||= new Set()).add(`@${a.login} #${i.number}`); }
  for (const p of prs) for (const mod of L.modulesOf((p.files || []).map(f => f.path), cfg.modules)) (active[mod] ||= new Set()).add(`@${p.author?.login} PR#${p.number}`);
  const risky = Object.entries(active).filter(([, s]) => new Set([...s].map(x => x.split(' ')[0])).size > 1);
  if (risky.length) out.push('Nguy cơ xung đột (nhiều người cùng sửa một module): ' + risky.map(([k, s]) => `${k}: ${[...s].join(', ')}`).join(' | '));
  if (hours) {
    out.push(`Trong ${hours} giờ qua:`);
    out.push('  Đã đóng: ' + (closed.map(i => `#${i.number}${i.stateReason === 'NOT_PLANNED' ? ' (hủy)' : ''}`).join(' ') || '—'));
    out.push('  PR đã merge: ' + (merged.map(p => `#${p.number} @${p.author?.login}`).join(' ') || '—'));
    const sens = merged.filter(p => (p.files || []).some(f => L.matchAny(cfg.sensitivePaths, f.path)));
    if (sens.length) out.push('  ⚠ Thay đổi chạm vùng nhạy cảm (API/schema/quyền/CI): ' + sens.map(p => '#' + p.number).join(' '));
    if (cfg.members.length) { // sync results posted by each member's 17:00 scheduler
      const slot = L.lastSlot(t, nowHM(), '17:00'), res = await syncStatus(slot, cfg);
      out.push(`Đồng bộ 17:00 ngày ${fmtDate(slot)}:`);
      for (const [l, s] of Object.entries(res)) if (!who || l === who) out.push(`  ${name(l)}: ${SYNC_LABEL[s]}`);
    }
  }
  out.push(DATA_NOTE);
  console.log(out.join('\n'));
}

// ---------------- lookups ----------------
async function cmdWho(o) {
  const q = o._.slice(1).join(' '), cfg = config();
  let found = L.resolveMember(q, cfg.members);
  if (!found.length && !cfg.members.length) {
    const st = load(), m = await me(st);
    const logins = await gh(['api', `repos/${m.repo}/assignees?per_page=100`, '--jq', '[.[].login]']);
    found = logins.filter(l => L.norm(l).includes(L.norm(q).replace(/\s/g, ''))).map(login => ({ login, name: login, match: 'login' }));
  }
  if (!found.length) console.log(`Không tìm thấy thành viên khớp "${q}". Hãy hỏi người dùng username GitHub, hoặc nhờ Technical Lead bổ sung .github/fcdf/team.json.`);
  else if (found.length > 1) console.log(`Có ${found.length} người khớp "${q}" — cần hỏi lại người dùng:\n` + found.map(f => `  @${f.login} — ${f.name} (${f.role || 'chưa ghi vai trò'})`).join('\n'));
  else console.log(`@${found[0].login} — ${found[0].name} (${found[0].role || 'chưa ghi vai trò'}) [khớp: ${found[0].match}]`);
}
async function cmdFind(o) {
  const q = o._.slice(1).join(' ');
  const r = await gh(['issue', 'list', '--state', 'open', '--search', `${q} in:title,body`, '--limit', '10', '--json', 'number,title,assignees,labels,url']);
  console.log(r.length ? `Issue đang mở có thể trùng với "${L.clean(q, 60)}":\n` + r.map(i => `  #${i.number} ${L.clean(i.title)} — ${(i.assignees || []).map(a => '@' + a.login).join(',') || 'chưa giao'} · ${L.STATUS_NAME[L.statusOf({ ...i, state: 'OPEN' })]}`).join('\n') + '\n' + DATA_NOTE : `Không thấy issue đang mở nào trùng với "${L.clean(q, 60)}".`);
}

// ---------------- assign / comment / depend / update / handoff ----------------
function validate(o, cfg) {
  if (o.type && !L.TYPES.includes(o.type)) throw new Refused(`Loại không hợp lệ: ${o.type}. Chọn: ${L.TYPES.join(', ')}`, 2);
  if (o.priority && !L.PRIORITIES.includes(o.priority)) throw new Refused(`Ưu tiên không hợp lệ: ${o.priority}. Chọn: ${L.PRIORITIES.join(', ')}`, 2);
  if (o.module && !cfg.modules[o.module]) throw new Refused(`Module không có trong team.json: ${o.module}. Hiện có: ${Object.keys(cfg.modules).join(', ')}`, 2);
  const due = o.due ? L.parseDeadline(`deadline ${o.due}`) : null;
  if (o.due && !due) throw new Refused(`Deadline không hợp lệ: ${o.due} (dùng YYYY-MM-DD hoặc dd/mm/yyyy)`, 2);
  const deps = o['blocked-by'] ? String(o['blocked-by']).split(',').map(s => Number(s.replace('#', '').trim())).filter(Boolean) : [];
  return { due, deps };
}
async function cmdAssign(o) {
  const st = load(), m = await me(st, { fresh: true }), cfg = config();
  const to = String(o.to || '').replace(/^@/, '');
  if (!to) throw new Refused('Thiếu --to <github-login>. Dùng "who <tên>" để tra username.', 2);
  const { due, deps } = validate(o, cfg);
  const canTriage = PERM[m.permission] >= PERM.TRIAGE;
  let n, url;
  if (o.issue) {
    n = Number(o.issue);
    const i = await gh(['issue', 'view', String(n), '--json', 'number,title,labels,url,assignees']);
    url = i.url;
    if (canTriage) {
      const args = ['issue', 'edit', String(n), '--add-assignee', to];
      for (const l of [o.module && `module:${o.module}`, o.priority && `priority:${o.priority}`].filter(Boolean)) args.push('--add-label', l);
      for (const d of deps) args.push('--add-blocked-by', String(d));
      await gh(args, { json: false });
    }
    await gh(['issue', 'comment', String(n), '--body-file', tmpFile(`📌 @${m.login} giao việc này cho @${to}.${due ? ` Deadline: ${due}.` : ''}${bodyArg(o) ? `\n\n${bodyArg(o)}` : ''}\n<!-- fcdf:assign -->`)], { json: false });
  } else {
    if (!o.title) throw new Refused('Thiếu --title.', 2);
    const type = o.type || 'task';
    const meta = [`**Người giao:** @${m.login} · **Người nhận:** @${to}`, `**Loại:** ${type} · **Module:** ${o.module || 'chưa xác định'} · **Ưu tiên:** ${o.priority || 'chưa đặt'} · **Deadline:** ${due || 'chưa đặt'}`, deps.length ? `**Phụ thuộc (bị chặn bởi):** ${deps.map(d => '#' + d).join(', ')}` : ''].filter(Boolean).join('\n');
    const body = `${bodyArg(o).trim()}\n\n---\n${meta}\n<!-- fcdf:task -->\n`;
    const args = ['issue', 'create', '--title', o.title, '--body-file', tmpFile(body)];
    if (canTriage) {
      args.push('--assignee', to);
      for (const l of [`type:${type}`, 'status:assigned', o.module && `module:${o.module}`, o.priority && `priority:${o.priority}`].filter(Boolean)) args.push('--label', l);
      if (deps.length) args.push('--blocked-by', deps.join(','));
    }
    url = await gh(args, { json: false });
    n = Number((url.match(/\/issues\/(\d+)/) || [])[1]);
  }
  const after = await gh(['issue', 'view', String(n), '--json', 'assignees,labels,url']);
  const assigned = (after.assignees || []).some(a => a.login === to);
  if (assigned) await projectSync(after.url, { status: 'assigned', due }, cfg);
  console.log(`✓ ${o.issue ? 'Đã cập nhật' : 'Đã tạo'} #${n} → @${to}${due ? ` · hạn ${fmtDate(due)}` : ''} · ${after.url || url}`);
  if (!assigned) console.log(`⚠ Chưa gán được @${to} làm người thực hiện (tài khoản của bạn có quyền ${m.permission}, cần TRIAGE trở lên). Issue đã nhắc tên @${to} nên họ vẫn nhận được thông báo; nhờ Technical Lead gán chính thức.`);
}
async function cmdComment(o) {
  const n = o._[1], body = bodyArg(o).trim();
  if (!n || !body) throw new Refused('Cần số issue/PR và --body hoặc --body-file.', 2);
  const mentions = o.mention ? String(o.mention).split(',').map(s => s.trim().replace(/^@/, '')).filter(Boolean) : [];
  if (mentions.length > 5) throw new Refused('Nhắc quá 5 người trong một bình luận — hãy chọn đúng người liên quan (tránh spam).', 2);
  if (mentions.some(x => x.includes('/')) && !o['allow-team']) throw new Refused('Nhắc cả nhóm (@org/team) cần --allow-team và chỉ dùng khi thật sự cần thông báo toàn nhóm.', 2);
  const text = (mentions.length ? mentions.map(x => '@' + x).join(' ') + ' ' : '') + body;
  await gh([o.pr ? 'pr' : 'issue', 'comment', String(n), '--body-file', tmpFile(text)], { json: false });
  console.log(`✓ Đã gửi bình luận vào ${o.pr ? 'PR' : 'issue'} #${n}${mentions.length ? ` (nhắc ${mentions.map(x => '@' + x).join(', ')})` : ''}.`);
}
async function cmdDepend(o) {
  const n = o._[1], deps = String(o.on || '').split(',').map(s => s.replace('#', '').trim()).filter(Boolean);
  if (!n || !deps.length) throw new Refused('Dùng: depend <issue> --on <issue>[,<issue>]', 2);
  try {
    const args = ['issue', 'edit', String(n)];
    for (const d of deps) args.push('--add-blocked-by', d);
    await gh(args, { json: false });
    console.log(`✓ #${n} được đánh dấu "bị chặn bởi" ${deps.map(d => '#' + d).join(', ')}.`);
  } catch (e) {
    await gh(['issue', 'comment', String(n), '--body', `⛓ Bị chặn bởi ${deps.map(d => '#' + d).join(', ')}.`], { json: false });
    console.log(`⚠ Không tạo được liên kết phụ thuộc chính thức (${e.message}); đã ghi chú bằng bình luận.`);
  }
}
async function findMergedPr(n) {
  const prs = await gh(['pr', 'list', '--state', 'merged', '--limit', '100', '--json', 'number,body,headRefName,closingIssuesReferences,url']);
  return prs.filter(p => L.nodes(p.closingIssuesReferences).some(r => r.number === n) || L.linkedIssues(p.body, p.headRefName).includes(n));
}
async function cmdUpdate(o) {
  const n = Number(o._[1]), status = o.status, note = bodyArg(o).trim(), cfg = config();
  const all = [...L.STATUSES, 'done', 'cancelled'];
  if (!n || !all.includes(status)) throw new Refused(`Dùng: update <issue> --status <${all.join('|')}> [--note "..."]`, 2);
  const i = await gh(['issue', 'view', String(n), '--json', 'number,title,state,labels,url,assignees']);
  const type = L.labelValue(i.labels, 'type') || 'task', code = L.CODE_TYPES.has(type);
  if (code && ['in-review', 'changes-requested', 'approved'].includes(status)) throw new Refused(`Với việc code, trạng thái "${L.STATUS_NAME[status]}" do Pull Request/review cập nhật tự động — hãy dùng quy trình gửi PR.`);
  if (status === 'blocked' && !note && !o.on) throw new Refused('Khi báo "bị chặn", hãy ghi rõ lý do (--note) hoặc việc đang chờ (--on #số).', 2);
  if (status === 'done') {
    if (code) {
      const prs = await findMergedPr(n);
      if (!prs.length) throw new Refused(`Chưa thể báo Done cho #${n}: chưa có Pull Request nào liên kết với nhiệm vụ này được merge. (Done = đã tích hợp + đạt tiêu chí nghiệm thu.)`);
      console.log(`PR đã merge liên kết: ${prs.map(p => '#' + p.number).join(', ')}`);
    }
    await gh(['issue', 'close', String(n), '--reason', 'completed', '--comment', note || '✅ Hoàn thành — đã đạt tiêu chí nghiệm thu.'], { json: false });
    await projectSync(i.url, { status: 'done' }, cfg);
  } else if (status === 'cancelled') {
    await gh(['issue', 'close', String(n), '--reason', 'not planned', '--comment', note || 'Nhiệm vụ không còn thực hiện.'], { json: false });
    await projectSync(i.url, { status: 'cancelled' }, cfg);
  } else {
    await setStatus(i, status, cfg);
    if (o.on) await cmdDepend({ _: ['depend', n], on: o.on });
    if (note) await gh(['issue', 'comment', String(n), '--body-file', tmpFile(`🔄 **${L.STATUS_NAME[status]}** — ${note}\n<!-- fcdf:update -->`)], { json: false });
  }
  console.log(`✓ #${n} → ${L.STATUS_NAME[status]}${note ? ' (đã ghi chú)' : ''} · ${i.url}`);
}
function unpushed(branch) {
  if (!branch || !refExists(branch)) return null;
  const up = git(['rev-parse', '--abbrev-ref', `${branch}@{u}`], { soft: true });
  if (!up) return 'nhánh chưa từng được gửi lên GitHub';
  const ahead = Number(git(['rev-list', '--count', `${up}..${branch}`], { soft: true }) || 0);
  return ahead ? `${ahead} commit chưa gửi lên GitHub` : null;
}
async function cmdHandoff(o) {
  const n = Number(o._[1]), to = String(o.to || '').replace(/^@/, ''), cfg = config();
  if (!n || !to) throw new Refused('Dùng: handoff <issue> --to <login> [--note "..."]', 2);
  const st = load(), m = await me(st, { fresh: true });
  const i = await gh(['issue', 'view', String(n), '--json', 'number,title,state,labels,url,assignees']);
  const mine = (i.assignees || []).some(a => a.login === m.login);
  if (!mine && PERM[m.permission] < PERM.TRIAGE) throw new Refused(`Bạn không phải người thực hiện #${n} và không có quyền giao lại.`);
  const cur = currentBranch();
  const branch = L.issueFromBranch(cur) === n ? cur : Object.keys(st.tasks || {}).find(b => st.tasks[b].n === n);
  const dirty = branch === cur ? dirtyFiles().length : 0;
  const pending = dirty ? `${dirty} file chưa commit` : unpushed(branch);
  if (pending) throw new Refused(`Chưa thể bàn giao #${n}: nhánh ${branch} còn ${pending}. Hãy lưu và gửi code lên GitHub trước (nói "gửi công việc lên GitHub") để người nhận tiếp tục được.`);
  const args = ['issue', 'edit', String(n), '--add-assignee', to];
  if (mine) args.push('--remove-assignee', m.login);
  await gh(args, { json: false });
  await setStatus(i, 'assigned', cfg);
  await gh(['issue', 'comment', String(n), '--body-file', tmpFile(`🔁 **Bàn giao** @${m.login} → @${to}\n- Nhánh: ${branch ? '`' + branch + '` (đã có trên GitHub)' : 'chưa có'}\n- Ghi chú: ${bodyArg(o) || 'không có'}\n<!-- fcdf:handoff -->`)], { json: false });
  console.log(`✓ Đã bàn giao #${n} cho @${to}. ${i.url}`);
}

// ---------------- start (claim + branch) ----------------
async function cmdStart(o) {
  const n = Number(o._[1]), cfg = config(), st = load();
  if (!n) throw new Refused('Dùng: start <issue> [--scope "path1,path2"] [--worktree]', 2);
  if (!isRepo()) throw new Refused('Thư mục chưa là git repository.');
  const m = await me(st, { fresh: true }); // remote state must be verifiable before claiming
  const i = await gh(['issue', 'view', String(n), '--json', 'number,title,state,assignees,labels,url,blockedBy']);
  if (i.state !== 'OPEN') throw new Refused(`#${n} đã đóng — không bắt đầu được.`);
  const type = L.labelValue(i.labels, 'type') || 'feature', target = L.branchName(n, i.title, type);
  const others = (i.assignees || []).map(a => a.login).filter(l => l !== m.login);
  if (others.length) throw new Refused(`#${n} đang do ${others.map(x => '@' + x).join(', ')} thực hiện. Claude không tự nhận thay. Gợi ý: nhắn hỏi trong issue (comment), đề xuất chia nhỏ việc, hoặc nhờ người giao việc điều phối.`);
  const labels = (i.labels || []).map(l => l.name);
  if (labels.includes('risk:high')) {
    if (!labels.includes('scope:approved')) throw new Refused(`#${n} là việc RỦI RO CAO. Cần Technical Lead duyệt phạm vi (gắn nhãn scope:approved) trước khi triển khai. Bạn vẫn có thể bổ sung mô tả/đề xuất trong issue.`);
    const leads = techLeads(cfg);
    if (leads.length) {
      const ev = await gh(['api', `repos/${m.repo}/issues/${n}/events?per_page=100`]);
      const by = (ev || []).filter(e => e.event === 'labeled' && e.label?.name === 'scope:approved').pop()?.actor?.login;
      if (!leads.includes(by)) throw new Refused(`Nhãn scope:approved trên #${n} không do Technical Lead (${leads.map(x => '@' + x).join(', ')}) gắn — cần Technical Lead duyệt.`);
    }
  }
  const cur = currentBranch(), dirty = dirtyFiles();
  if (dirty.length && cur !== target) throw new Refused(`Có ${dirty.length} thay đổi chưa lưu trên nhánh "${cur}": ${dirty.slice(0, 8).join(', ')}${dirty.length > 8 ? '…' : ''}\nClaude sẽ không ghi đè. Hãy lưu (commit) vào nhiệm vụ đang làm, hoặc cất tạm (git stash) rồi bắt đầu lại.`);
  const warn = [];
  const openDeps = L.nodes(i.blockedBy).filter(b => b.state !== 'CLOSED');
  if (openDeps.length) warn.push(`Nhiệm vụ đang chờ ${openDeps.map(b => '#' + b.number).join(', ')} chưa xong — chỉ dùng dữ liệu giả (mock) ở máy local, không dùng cho production.`);
  if (!(i.assignees || []).some(a => a.login === m.login)) {
    await gh(['issue', 'edit', String(n), '--add-assignee', m.login], { json: false });
    const after = await gh(['issue', 'view', String(n), '--json', 'assignees']);
    const rivals = (after.assignees || []).map(a => a.login).filter(l => l !== m.login);
    if (rivals.length) {
      await gh(['issue', 'edit', String(n), '--remove-assignee', m.login], { json: false });
      throw new Refused(`Xung đột: ${rivals.map(x => '@' + x).join(', ')} vừa nhận #${n} cùng lúc với bạn. Bạn đã được gỡ khỏi issue để tránh làm trùng — hãy trao đổi trong issue để thống nhất.`, 4);
    }
  }
  const mod = L.labelValue(i.labels, 'module');
  const scope = o.scope ? String(o.scope).split(',').map(s => s.trim()).filter(Boolean) : cfg.modules[mod]?.paths || [];
  const [prs, sameModule] = await Promise.all([
    gh(['pr', 'list', '--state', 'open', '--limit', '50', '--json', 'number,title,author,files']),
    mod ? gh(['issue', 'list', '--state', 'open', '--label', `module:${mod}`, '--label', 'status:in-progress', '--json', 'number,title,assignees']) : [],
  ]);
  for (const p of prs) { const hit = (p.files || []).filter(f => L.matchAny(scope, f.path)).map(f => f.path); if (p.author?.login !== m.login && hit.length) warn.push(`PR #${p.number} của @${p.author?.login} cũng đang sửa: ${hit.slice(0, 5).join(', ')} — nên trao đổi trước để tránh xung đột.`); }
  for (const s of sameModule) if (s.number !== n && (s.assignees || []).some(a => a.login !== m.login)) warn.push(`#${s.number} (${(s.assignees || []).map(a => '@' + a.login).join(',')}) cũng đang làm module ${mod}.`);
  const base = cfg.baseBranch || m.base;
  if (hasRemote()) git(['fetch', 'origin', base], { soft: true, timeout: 60000 });
  const baseRef = refExists(`origin/${base}`) ? `origin/${base}` : refExists(base) ? base : 'HEAD';
  let where = ROOT;
  if (o.worktree) {
    where = path.join(path.dirname(ROOT), `${path.basename(ROOT)}-worktrees`, String(n));
    if (!fs.existsSync(where)) git(refExists(target) ? ['worktree', 'add', where, target] : ['worktree', 'add', '--no-track', '-b', target, where, baseRef]);
  } else if (cur !== target) {
    if (refExists(target)) git(['switch', target]);
    else if (refExists(`origin/${target}`)) git(['switch', '--track', `origin/${target}`]);
    else git(['switch', '--no-track', '-c', target, baseRef]);
  }
  await setStatus(i, 'in-progress', cfg);
  await gh(['issue', 'comment', String(n), '--body-file', tmpFile(`🚧 @${m.login} bắt đầu thực hiện.\n- Nhánh: \`${target}\`\n- Phạm vi dự kiến: ${scope.length ? scope.map(s => '`' + s + '`').join(', ') : 'chưa xác định'}\n<!-- fcdf:start -->`)], { json: false });
  st.tasks = { ...(st.tasks || {}), [target]: { n, scope, at: Date.now() } };
  save(st);
  console.log(`✓ Đã nhận #${n} "${L.clean(i.title)}" → In Progress\n  Nhánh: ${target}${o.worktree ? `\n  Thư mục làm việc riêng (worktree): ${where}` : ''}\n  Phạm vi: ${scope.join(', ') || 'chưa xác định'}`);
  if (warn.length) console.log('⚠ Lưu ý:\n' + warn.map(w => '  - ' + w).join('\n'));
}

// ---------------- precheck (before commit/push/PR) ----------------
function precheck(o = {}) {
  const cfg = config(), st = load(), checks = [];
  const add = (status, name, detail = '') => checks.push({ status, name, detail });
  const cur = currentBranch(), base = o.base || cfg.baseBranch;
  if (cfg.protectedBranches.some(p => L.matchPath(p, cur))) add('FAIL', 'Nhánh', `Đang ở nhánh được bảo vệ "${cur}" — phải làm trên nhánh nhiệm vụ.`);
  else if (!L.issueFromBranch(cur)) add('WARN', 'Nhánh', `"${cur}" không theo quy ước <loại>/<số-issue>-<tên> nên không tự liên kết được nhiệm vụ.`);
  else add('PASS', 'Nhánh', `${cur} → #${L.issueFromBranch(cur)}`);
  if (hasRemote() && git(['fetch', 'origin', base], { soft: true, timeout: 60000 }) === null) add('WARN', 'Đồng bộ', `Không tải được origin/${base} (offline?) — kết quả so sánh có thể cũ.`);
  const baseRef = refExists(`origin/${base}`) ? `origin/${base}` : refExists(base) ? base : null;
  const dirty = dirtyFiles();
  const committed = baseRef ? (git(['diff', '--name-only', `${baseRef}...HEAD`], { soft: true }) || '').split('\n').filter(Boolean) : [];
  const files = [...new Set([...committed, ...dirty])];
  add(dirty.length ? 'INFO' : 'PASS', 'Thay đổi', `${files.length} file thay đổi so với ${baseRef || '(chưa có base)'}; ${dirty.length} file chưa commit.`);
  if (baseRef) {
    const behind = Number(git(['rev-list', '--count', `HEAD..${baseRef}`], { soft: true }) || 0);
    if (behind) add('WARN', 'Cập nhật', `${baseRef} có ${behind} commit mới — cần cập nhật nhánh (merge/rebase) trước khi gửi.`);
    try { execFileSync('git', ['merge-tree', '--write-tree', '--name-only', '--no-messages', baseRef, 'HEAD'], { cwd: ROOT, stdio: 'pipe', encoding: 'utf8', maxBuffer: 512 << 20 }); add('PASS', 'Xung đột', `Không xung đột với ${baseRef}.`); }
    catch (e) { const list = String(e.stdout || '').split('\n').slice(1).filter(Boolean); add(list.length ? 'FAIL' : 'WARN', 'Xung đột', list.length ? `Xung đột với ${baseRef} ở: ${list.join(', ')} — cần giải quyết cẩn thận, không tự chọn hết một phía.` : 'Không kiểm tra được xung đột (git cần ≥ 2.38).'); }
  }
  const scope = st.tasks?.[cur]?.scope || [];
  const out = scope.length ? files.filter(f => !L.matchAny(scope, f)) : [];
  if (out.length) add('WARN', 'Phạm vi', `File ngoài phạm vi đã công bố (${scope.join(', ')}): ${out.slice(0, 10).join(', ')} — xác nhận có thuộc nhiệm vụ không; nếu không, không commit chung.`);
  const sens = files.filter(f => L.matchAny(cfg.sensitivePaths, f) || Object.values(cfg.modules).some(mm => mm.risk === 'high' && L.matchAny(mm.paths, f)));
  if (sens.length) add('WARN', 'Rủi ro cao', `Chạm vùng nhạy cảm: ${sens.slice(0, 10).join(', ')} — PR cần Technical Lead review/duyệt.`);
  const diff = baseRef ? (git(['diff', `${baseRef}...HEAD`], { soft: true }) || '') + '\n' + (git(['diff', 'HEAD'], { soft: true }) || '') : git(['diff', '--cached'], { soft: true }) || '';
  const untracked = (git(['ls-files', '--others', '--exclude-standard'], { soft: true }) || '').split('\n').filter(Boolean);
  const findings = [...L.scanDiff(diff), ...untracked.flatMap(f => {
    if (L.isSecretFile(f)) return [{ file: f, line: 0, rule: 'secret-file', preview: 'file' }];
    try { const p = path.join(ROOT, f); return fs.statSync(p).size < 20e6 ? L.scanText(fs.readFileSync(p, 'utf8'), f) : []; } catch { return []; }
  })];
  add(findings.length ? 'FAIL' : 'PASS', 'Secrets', findings.length ? findings.slice(0, 10).map(f => `${f.file}:${f.line} ${f.rule} ${f.preview}`).join('; ') : 'Không phát hiện secret.');
  const big = files.filter(f => { try { return fs.statSync(path.join(ROOT, f)).size > 10e6; } catch { return false; } });
  if (big.length) add('WARN', 'File lớn', `${big.join(', ')} > 10MB — mỗi lần sửa làm repo nặng thêm; cân nhắc tách ảnh base64 ra file riêng.`);
  return { ok: !checks.some(c => c.status === 'FAIL'), risk: sens.length ? 'high' : 'normal', branch: cur, issue: L.issueFromBranch(cur), files, checks };
}
function cmdPrecheck(o) {
  const r = precheck(o);
  if (o.json) return console.log(JSON.stringify(r, null, 2)), r.ok ? 0 : 1;
  const icon = { PASS: '✅', WARN: '⚠️ ', FAIL: '❌', INFO: 'ℹ️ ' };
  console.log(`KIỂM TRA TRƯỚC KHI GỬI — nhánh ${r.branch}\n` + r.checks.map(c => `${icon[c.status]} ${c.status.padEnd(4)} ${c.name}: ${c.detail}`).join('\n') + `\nKết luận: ${r.ok ? 'có thể gửi (sau khi chạy kiểm thử phù hợp)' : 'CHƯA ĐƯỢC GỬI — sửa các mục FAIL trước'}${r.risk === 'high' ? ' · RỦI RO CAO' : ''}`);
  return r.ok ? 0 : 1;
}

// ---------------- merge governance ----------------
// An approval is written ONLY by the UserPromptSubmit hook from the user's own words, is bound to one PR + head commit,
// expires after merge.approvalTtlMinutes and is consumed by a merge. The agent can never create one.
const approvalsFile = () => path.join(cacheDir(), 'approvals.json');
const loadApprovals = () => { try { return JSON.parse(fs.readFileSync(approvalsFile(), 'utf8')); } catch { return {}; } };
const saveApprovals = a => { fs.mkdirSync(path.dirname(approvalsFile()), { recursive: true }); fs.writeFileSync(approvalsFile(), JSON.stringify(a)); };
const mergePolicy = cfg => ({ method: 'squash', minApprovals: 1, requiredChecks: [], approvalTtlMinutes: 30, ...cfg.merge });
const canMerge = (cfg, login) => { const x = cfg.members.find(mm => mm.login === login); return !!x && (/tech[- ]?lead/i.test(x.role || '') || x.canMerge === true); };

async function cmdMerge(o) {
  const n = Number(o._[1]), cfg = config(), pol = mergePolicy(cfg), st = load();
  if (!n) throw new Refused('Dùng: merge <số PR>', 2);
  const m = await me(st, { fresh: true });
  const p = await gh(['pr', 'view', String(n), '--json', 'number,title,state,isDraft,author,headRefOid,headRefName,baseRefName,mergeable,mergeStateStatus,reviewDecision,latestReviews,statusCheckRollup,url']);
  const fails = [];
  if (!canMerge(cfg, m.login)) fails.push(`@${m.login} chưa có quyền yêu cầu merge theo .github/fcdf/team.json (cần vai trò tech-lead hoặc "canMerge": true).`);
  if (PERM[m.permission] < PERM.WRITE) fails.push(`Tài khoản GitHub @${m.login} có quyền ${m.permission} — cần WRITE trở lên để merge.`);
  if (p.state !== 'OPEN') fails.push(`PR #${n} không còn mở (${p.state}).`);
  if (p.isDraft) fails.push('PR đang là bản nháp (Draft) — chưa sẵn sàng.');
  if (p.mergeable === 'CONFLICTING' || p.mergeStateStatus === 'DIRTY') fails.push(`PR có xung đột với nhánh ${p.baseRefName} — cần giải quyết trước.`);
  else if (p.mergeable !== 'MERGEABLE') fails.push(`GitHub chưa xác định được PR có merge được không (${p.mergeable || 'UNKNOWN'}) — thử lại sau ít phút.`);
  const checks = L.nodes(p.statusCheckRollup).map(c => ({ name: c.name || c.context, ok: ['SUCCESS', 'NEUTRAL', 'SKIPPED'].includes(c.conclusion || c.state), running: (c.status && c.status !== 'COMPLETED') || c.state === 'PENDING' }));
  const bad = checks.filter(c => !c.ok);
  if (bad.length) fails.push(`Kiểm tra tự động chưa đạt: ${bad.map(c => `${c.name}${c.running ? ' (đang chạy)' : ''}`).join(', ')}.`);
  for (const r of pol.requiredChecks) if (!checks.some(c => c.name === r && c.ok)) fails.push(`Thiếu kiểm tra bắt buộc "${r}" ở trạng thái đạt.`);
  const approvedBy = L.nodes(p.latestReviews).filter(r => r.state === 'APPROVED' && r.author?.login !== p.author?.login).map(r => r.author.login);
  if (p.reviewDecision === 'CHANGES_REQUESTED') fails.push('Reviewer đang yêu cầu chỉnh sửa (Changes Requested).');
  if (approvedBy.length < pol.minApprovals) fails.push(`Cần ${pol.minApprovals} lượt approve từ người khác tác giả (hiện có ${approvedBy.length}).`);
  if (p.mergeStateStatus === 'BLOCKED' && !fails.length) fails.push('GitHub báo PR bị chặn bởi quy tắc bảo vệ nhánh (review/kiểm tra bắt buộc). Không dùng quyền admin để vượt qua.');
  const sha = p.headRefOid, short = String(sha).slice(0, 7);
  console.log([`PR #${n} "${L.clean(p.title)}" → ${p.baseRefName} · commit ${short} · tác giả @${p.author?.login}`,
    `- Người yêu cầu: @${m.login} (${canMerge(cfg, m.login) ? 'được phép merge' : 'chưa được phép'} · quyền GitHub ${m.permission})`,
    `- Kiểm tra tự động: ${checks.length ? checks.map(c => `${c.name} ${c.ok ? '✅' : c.running ? '⏳' : '❌'}`).join(', ') : 'không có'}`,
    `- Review: ${approvedBy.length ? 'approve bởi ' + approvedBy.map(x => '@' + x).join(', ') : 'chưa có approve'}${pol.minApprovals ? ` (cần ${pol.minApprovals})` : ' (chính sách hiện tại không bắt buộc approve)'}`,
    `- Xung đột: ${p.mergeable === 'MERGEABLE' ? 'không' : p.mergeable}`].join('\n'));
  st.presented = { pr: n, sha, at: Date.now() };
  save(st);
  if (fails.length) throw new Refused('Chưa đủ điều kiện merge:\n' + fails.map(f => '  - ' + f).join('\n'));
  const all = loadApprovals(), ap = all[n];
  const fresh = ap && Date.now() - ap.at < pol.approvalTtlMinutes * 6e4 && ap.login === m.login;
  if (!fresh) {
    console.log(`\nĐủ điều kiện kỹ thuật. Cần người có thẩm quyền (@${m.login}) xác nhận rõ ràng trong khung chat, ví dụ: "đồng ý merge PR #${n}". Phê duyệt chỉ áp dụng cho commit ${short} và hết hạn sau ${pol.approvalTtlMinutes} phút.`);
    return 5;
  }
  if (!ap.sha || ap.sha !== sha) {
    delete all[n]; saveApprovals(all);
    throw new Refused(`PR #${n} đã thay đổi sau khi được phê duyệt (duyệt ${String(ap.sha || 'không rõ').slice(0, 7)}, hiện tại ${short}). Cần xem lại thay đổi mới và phê duyệt lại.`);
  }
  delete all[n]; saveApprovals(all); // one approval = one merge attempt
  await gh(['pr', 'merge', String(n), `--${pol.method}`, '--match-head-commit', sha], { json: false }); // never --admin
  await gh(['pr', 'comment', String(n), '--body-file', tmpFile(`✅ Đã merge commit \`${short}\` theo yêu cầu của @${m.login} (phê duyệt lúc ${fmtTime(ap.at)}). Kiểm tra: ${checks.map(c => c.name).join(', ') || 'không có'} đạt · review: ${approvedBy.map(x => '@' + x).join(', ') || 'không bắt buộc'}.\n<!-- fcdf:merged -->`)], { json: false }).catch(() => {});
  console.log(`✓ Đã merge PR #${n} vào ${p.baseRefName} (commit ${short}). Issue có "Closes #số" sẽ tự đóng; GitHub Actions cập nhật trạng thái nhiệm vụ. ${p.url}`);
  return 0;
}
async function recordApproval(prompt, st) {
  const a = L.parseMergeApproval(prompt);
  if (!a) return null;
  const all = loadApprovals(), login = st.me?.login || null, ttl = mergePolicy(config()).approvalTtlMinutes;
  if (a.affirm) {
    const p = st.presented;
    if (!p || Date.now() - p.at > ttl * 6e4) return null;
    all[p.pr] = { sha: p.sha, at: Date.now(), login, via: 'xác nhận sau khi xem điều kiện' };
    saveApprovals(all);
    return `FCDF: người dùng vừa phê duyệt merge PR #${p.pr} tại commit ${String(p.sha).slice(0, 7)} (chỉ commit này, hết hạn sau ${ttl} phút). Chạy: node scripts/development/fcdf.mjs merge ${p.pr}`;
  }
  let sha = null;
  try { sha = (await gh(['pr', 'view', String(a.pr), '--json', 'headRefOid'])).headRefOid; } catch { /* offline: merge refuses an approval without a commit */ }
  all[a.pr] = { sha, at: Date.now(), login, via: 'yêu cầu trực tiếp' };
  saveApprovals(all);
  return `FCDF: người dùng yêu cầu merge PR #${a.pr}${sha ? ` (commit hiện tại ${sha.slice(0, 7)})` : ''}. Review trước nếu chưa review; rồi chạy: node scripts/development/fcdf.mjs merge ${a.pr} (lệnh tự kiểm tra quyền, CI, review, xung đột, đúng commit).`;
}

// ---------------- branch protection (Technical Lead) ----------------
async function cmdProtect(o) {
  const cfg = config(), pol = mergePolicy(cfg), st = load(), m = await me(st, { fresh: true }), base = cfg.baseBranch;
  const want = {
    required_status_checks: pol.requiredChecks.length ? { strict: false, contexts: pol.requiredChecks } : null,
    enforce_admins: true,
    required_pull_request_reviews: { required_approving_review_count: pol.minApprovals, dismiss_stale_reviews: true, require_code_owner_reviews: cfg.members.length > 1 },
    restrictions: null, allow_force_pushes: false, allow_deletions: false,
  };
  let cur = null;
  try { cur = await gh(['api', `repos/${m.repo}/branches/${base}/protection`]); } catch (e) { if (e.kind !== 'notfound') throw e; }
  console.log(`Bảo vệ nhánh ${base} trên ${m.repo}: ${cur ? 'ĐÃ BẬT' : 'CHƯA BẬT'}${cur ? ` · approve cần ${cur.required_pull_request_reviews?.required_approving_review_count ?? 0} · kiểm tra bắt buộc ${(cur.required_status_checks?.contexts || []).join(', ') || 'không'} · force push ${cur.allow_force_pushes?.enabled ? 'cho phép' : 'cấm'}` : ''}`);
  console.log(`Đề xuất theo team.json: bắt buộc PR, ${pol.minApprovals} approve${cfg.members.length > 1 ? ' + Code Owners' : ''}, kiểm tra bắt buộc ${pol.requiredChecks.join(', ') || '(không)'}, áp dụng cả admin, cấm force push/xóa nhánh.`);
  if (!o.apply) return console.log('Bật: Technical Lead chạy "node scripts/development/fcdf.mjs protect --apply" (hoặc GitHub → Settings → Branches). Repo private gói Free không hỗ trợ bảo vệ nhánh.'), 0;
  if (!techLeads(cfg).includes(m.login) || PERM[m.permission] < PERM.ADMIN) throw new Refused(`Chỉ Technical Lead có quyền ADMIN mới bật được bảo vệ nhánh (bạn: ${m.permission}).`);
  await gh(['api', '-X', 'PUT', `repos/${m.repo}/branches/${base}/protection`, '--input', tmpFile(JSON.stringify(want))]);
  console.log(`✓ Đã bật bảo vệ nhánh ${base}.`);
  return 0;
}

// ---------------- hooks (Claude Code) ----------------
async function readStdin() {
  if (process.stdin.isTTY) return {};
  let s = '';
  for await (const c of process.stdin) s += c;
  try { return JSON.parse(s); } catch { return {}; }
}
const emit = obj => process.stdout.write(JSON.stringify(obj));

async function hookPreBash(input) {
  const cmd = input?.tool_input?.command || '';
  let r;
  try {
    const cfg = config();
    r = L.classifyBash(cmd, { branch: currentBranch(), protected: cfg.protectedBranches });
    if (r.decision === 'scan-commit' || r.decision === 'scan-push') {
      let diff = '';
      if (r.decision === 'scan-commit') diff = git(['diff', /\bcommit\b[^|;&]*\s(-[a-zA-Z]*a[a-zA-Z]*|--all)\b/.test(cmd) ? 'HEAD' : '--cached'], { soft: true }) || '';
      else { const up = git(['rev-parse', '--abbrev-ref', '@{u}'], { soft: true }); const b = up || (refExists(`origin/${cfg.baseBranch}`) ? `origin/${cfg.baseBranch}` : null); diff = b ? git(['diff', `${b}...HEAD`], { soft: true }) || '' : ''; }
      const f = L.scanDiff(diff);
      r = f.length ? { decision: 'deny', reason: `Phát hiện có thể là secret, không được ${r.decision === 'scan-commit' ? 'commit' : 'push'}: ${f.slice(0, 5).map(x => `${x.file}:${x.line} (${x.rule} ${x.preview})`).join('; ')}. Hãy gỡ secret, dùng biến môi trường/.env (không commit).` } : { decision: 'allow' };
    }
  } catch (e) {
    r = /push\s.*(\s-f\b|--force)|reset\s+--hard|pr\s+merge/.test(cmd) ? { decision: 'deny', reason: 'Lệnh nguy hiểm (guard lỗi nội bộ: ' + e.message + ')' } : { decision: 'allow' };
  }
  if (r.decision === 'deny') emit({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: `[FUDII guard] ${r.reason}` } });
}
function hookPreEdit(input) {
  const r = L.classifyEdit(input?.tool_input?.file_path || input?.tool_input?.notebook_path || '');
  if (r.decision === 'deny') emit({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: `[FUDII guard] ${r.reason}` } });
}
function checkpointLine(cp) {
  return cp?.branch ? `Phiên trước (${fmtTime(cp.at)}): nhánh ${cp.branch}${cp.issue ? ` (#${cp.issue})` : ''}, ${cp.dirty} file chưa commit.` : '';
}
async function hookSessionStart() {
  setGhTimeout(8000);
  const st = load();
  const cp = [checkpointLine(st.checkpoint), st.lastSync ? `Đồng bộ tự động gần nhất (${fmtDate(st.lastSync.slot)}): ${st.lastSync.summary}` : ''].filter(Boolean).join('\n');
  if (!isRepo()) return emit({ systemMessage: 'FUDII: thư mục này chưa là git repository — nói "cài đặt môi trường" để thiết lập.', hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: 'FCDF: not a git repo. Suggest the onboarding skill.' } });
  try {
    const { d, stale, reason } = await getInbox(st);
    const text = renderInbox(d, { stale, reason, seen: new Set(st.seen || []) });
    st.seen = inboxKeys(d); save(st);
    emit({ systemMessage: [text, cp].filter(Boolean).join('\n'), hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: `${text}\n${cp}\nFCDF: dùng skill "team" cho mọi thao tác cộng tác. Không tự bắt đầu code khi người dùng chưa chọn nhiệm vụ.` } });
  } catch (e) {
    const msg = `FUDII: chưa đồng bộ được GitHub — ${e.message} Làm việc local vẫn bình thường; các thao tác cần xác minh trên GitHub (nhận việc, giao việc, gửi PR) sẽ được hoãn.`;
    emit({ systemMessage: [msg, cp].filter(Boolean).join('\n'), hookSpecificOutput: { hookEventName: 'SessionStart', additionalContext: `${msg}\n${cp}` } });
  }
}
async function hookPrompt(input) {
  setGhTimeout(6000);
  const st = load(), cfg = config();
  const approval = await recordApproval(input?.prompt, st).catch(() => null);
  if (approval) return emit({ hookSpecificOutput: { hookEventName: 'UserPromptSubmit', additionalContext: approval } });
  if (!st.me || Date.now() - (st.inbox?.at || 0) < cfg.promptCheckMinutes * 6e4) return;
  if (Date.now() - (st.lastPromptTry || 0) < 5 * 6e4) return; // back off after failures
  st.lastPromptTry = Date.now(); save(st);
  try {
    const { d } = await getInbox(st, { refresh: true });
    const seen = new Set(st.seen || []), fresh = inboxKeys(d).filter(k => !seen.has(k));
    st.seen = inboxKeys(d); save(st);
    if (!fresh.length) return;
    const text = renderInbox(d, { seen });
    emit({ systemMessage: `FUDII: có ${fresh.length} cập nhật mới trên GitHub (nói "xem hộp thư").`, hookSpecificOutput: { hookEventName: 'UserPromptSubmit', additionalContext: text } });
  } catch { /* offline: stay silent, SessionStart/inbox already show staleness */ }
}
function hookStop(input) {
  if (input?.stop_hook_active || !isRepo()) return;
  const b = currentBranch(), n = L.issueFromBranch(b);
  if (!n) return;
  const dirty = dirtyFiles().length, ahead = unpushed(b);
  if (!dirty && !ahead) return;
  const st = load(), key = `${b}:${dirty}:${git(['rev-parse', 'HEAD'], { soft: true })}`;
  if (st.stopKey === key) return;
  st.stopKey = key; save(st);
  emit({ systemMessage: `📌 #${n} (${b}): ${dirty ? `${dirty} file chưa lưu` : ''}${dirty && ahead ? ', ' : ''}${ahead || ''}. Khi xong, nói "kiểm tra và gửi công việc để review"; nếu đang dở, nói "cập nhật tiến độ".` });
}
function hookSessionEnd() {
  if (!isRepo()) return;
  const st = load(), b = currentBranch();
  st.checkpoint = { at: Date.now(), branch: b, issue: L.issueFromBranch(b), dirty: dirtyFiles().length };
  save(st);
}

// ---------------- doctor / setup / codeowners ----------------
async function cmdDoctor() {
  const rows = [], add = (s, name, detail) => rows.push([s, name, detail]);
  const v = Number(process.versions.node.split('.')[0]);
  add(v >= 20 ? 'PASS' : 'FAIL', 'Node.js', `v${process.versions.node}${v >= 20 ? '' : ' — cần ≥ 20 (cài Node LTS)'}`);
  const gv = git(['--version'], { soft: true });
  add(gv ? 'PASS' : 'FAIL', 'Git', gv || 'chưa cài — chạy bootstrap');
  const repo = isRepo();
  add(repo ? 'PASS' : 'FAIL', 'Git repository', repo ? ROOT : 'thư mục chưa là git repo — clone từ GitHub bằng bootstrap');
  if (repo) {
    add(hasRemote() ? 'PASS' : 'WARN', 'Remote origin', git(['remote', 'get-url', 'origin'], { soft: true }) || 'chưa liên kết GitHub (Technical Lead tạo repo rồi: git remote add origin <url>)');
    const nm = git(['config', 'user.name'], { soft: true }), em = git(['config', 'user.email'], { soft: true });
    add(nm && em ? 'PASS' : 'FAIL', 'Danh tính git', nm && em ? `${nm} <${em}>` : 'chưa đặt — chạy: git config --global user.name "Tên bạn" và user.email "email GitHub của bạn"');
  }
  let ghOk = false;
  try { const ver = await gh(['--version'], { json: false }); add('PASS', 'GitHub CLI', ver.split('\n')[0]); ghOk = true; } catch (e) { add('FAIL', 'GitHub CLI', e.message); }
  if (ghOk) {
    try {
      const st = load(), m = await me(st, { fresh: true });
      add('PASS', 'Tài khoản GitHub', `@${m.login} · ${m.repo} · quyền ${m.permission}`);
      const cfg = config();
      add(cfg.members.some(x => x.login === m.login) ? 'PASS' : 'WARN', 'Team registry', cfg.members.some(x => x.login === m.login) ? 'có tên bạn trong .github/fcdf/team.json' : `@${m.login} chưa có trong .github/fcdf/team.json — nhờ Technical Lead bổ sung (tên hiển thị, vai trò, module)`);
      const labels = (await gh(['label', 'list', '--limit', '300', '--json', 'name'])).map(l => l.name);
      const miss = L.STATUSES.map(s => `status:${s}`).filter(l => !labels.includes(l));
      add(miss.length ? 'WARN' : 'PASS', 'Nhãn trạng thái', miss.length ? `thiếu ${miss.length} nhãn — Technical Lead chạy: node scripts/development/fcdf.mjs setup` : 'đủ');
    } catch (e) { add('FAIL', 'Kết nối GitHub', e.message); }
  }
  try { const s = JSON.parse(fs.readFileSync(path.join(ROOT, '.claude/settings.json'), 'utf8')); add(s.hooks ? 'PASS' : 'WARN', 'Cấu hình Claude', '.claude/settings.json hợp lệ' + (s.hooks ? ', có hooks' : ', thiếu hooks')); }
  catch (e) { add('FAIL', 'Cấu hình Claude', '.claude/settings.json lỗi: ' + e.message); }
  try { const c = config(); add('PASS', 'team.json', `${c.members.length} thành viên, ${Object.keys(c.modules).length} module`); } catch (e) { add('FAIL', 'team.json', e.message); }
  const home = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
  let plugins = {};
  try { plugins = JSON.parse(fs.readFileSync(path.join(home, 'plugins/installed_plugins.json'), 'utf8')).plugins || {}; } catch { /* none */ }
  for (const [p, need] of [['superpowers', 'WARN'], ['frontend-design', 'INFO']]) {
    const k = Object.keys(plugins).find(x => x.startsWith(p + '@'));
    add(k ? 'PASS' : need, `Plugin ${p}`, k ? k : `chưa cài — trong Claude Code gõ: /plugin install ${p}@claude-plugins-official (framework vẫn chạy, dùng quy trình dự phòng)`);
  }
  const tool = cmd => { try { return execSync(`${cmd} --version`, { encoding: 'utf8', stdio: 'pipe', timeout: 15000, windowsHide: true }).trim().split('\n')[0]; } catch { return null; } };
  const cl = tool('claude');
  add(cl ? 'PASS' : 'INFO', 'Claude Code CLI', cl || 'không có trên PATH (dùng extension VS Code thì không sao)');
  const pw = tool('playwright-cli');
  add(pw ? 'PASS' : 'INFO', 'Playwright CLI (kiểm thử giao diện)', pw || 'tùy chọn — cài khi cần: npm install -g @playwright/cli@latest');
  const dk = tool('docker');
  add(dk ? 'PASS' : 'INFO', 'Docker', dk || 'chưa cần cho prototype HTML hiện tại');
  const pkg = fs.existsSync(path.join(ROOT, 'package.json'));
  add(pkg ? 'INFO' : 'SKIP', 'Ứng dụng chạy local', pkg ? 'có package.json — xem README để chạy dev server' : 'repo hiện chỉ có prototype HTML tĩnh — mở trực tiếp file .html, chưa có server/health check');
  const icon = { PASS: '✅', WARN: '⚠️ ', FAIL: '❌', INFO: 'ℹ️ ', SKIP: '⏭ ' };
  console.log('FUDII DOCTOR\n' + rows.map(([s, n, d]) => `${icon[s]} ${s.padEnd(4)} ${n}: ${d}`).join('\n'));
  const fails = rows.filter(r => r[0] === 'FAIL').length;
  console.log(fails ? `\n${fails} mục cần sửa. Nói với Claude: "sửa giúp tôi các lỗi cài đặt".` : '\nMôi trường sẵn sàng.');
  return fails ? 1 : 0;
}
async function cmdSetup(o) {
  const st = load(), m = await me(st, { fresh: true }), cfg = config();
  if (PERM[m.permission] < PERM.WRITE) throw new Refused(`Cần quyền WRITE trở lên để tạo nhãn (bạn có ${m.permission}).`);
  const have = (await gh(['label', 'list', '--limit', '300', '--json', 'name'])).map(l => l.name);
  if (have.includes('status:todo') && !have.includes('status:assigned')) { await gh(['label', 'edit', 'status:todo', '--name', 'status:assigned'], { json: false }); console.log('✓ Đổi nhãn status:todo → status:assigned (giữ nguyên các issue đang gắn).'); }
  const labels = [...L.LABELS, ...Object.entries(cfg.modules).map(([k, v]) => [`module:${k}`, 'EDEDED', L.clean(`Module: ${v.description || k}`, 100)])];
  for (const [name, color, desc] of labels) await gh(['label', 'create', name, '--color', color, '--description', desc, '--force'], { json: false });
  console.log(`✓ Đã tạo/cập nhật ${labels.length} nhãn.`);
  if (o.project) {
    const owner = m.repo.split('/')[0];
    const p = await gh(['project', 'create', '--owner', owner, '--title', String(o.project), '--format', 'json']);
    await gh(['project', 'link', String(p.number), '--owner', owner, '--repo', m.repo], { json: false });
    await gh(['project', 'field-create', String(p.number), '--owner', owner, '--name', 'Deadline', '--data-type', 'DATE'], { json: false });
    const file = path.join(CFG_ROOT, '.github/fcdf/team.json'), raw = JSON.parse(fs.readFileSync(file, 'utf8'));
    raw.project = { owner, number: p.number };
    fs.writeFileSync(file, JSON.stringify(raw, null, 2) + '\n');
    console.log(`✓ Đã tạo GitHub Project #${p.number} (${p.url || ''}) và ghi vào team.json.\n  Việc còn lại trên giao diện web: (1) sửa tùy chọn trường Status: ${Object.values(L.STATUS_NAME).join(', ')}; (2) bật Workflows mặc định: Auto-add, Item closed→Done, PR merged→Done, Code changes requested→Changes Requested, Code review approved→Approved. Xem docs/development/TECH_LEAD_GUIDE.md.`);
  }
}
function cmdCodeowners(o) {
  const cfg = config(), at = a => a.map(x => '@' + x).join(' ');
  const anchor = p => (p.startsWith('**') || p.startsWith('/') ? p : '/' + p);
  const leads = techLeads(cfg);
  const lines = ['# Sinh tự động: node scripts/development/fcdf.mjs codeowners --write (nguồn: .github/fcdf/team.json)', '# Dòng sau ghi đè dòng trước. Cần bật "Require review from Code Owners" trong branch protection để có hiệu lực bắt buộc.'];
  if (leads.length) lines.push(`* ${at(leads)}`);
  for (const [k, mod] of Object.entries(cfg.modules)) {
    const owners = mod.owners?.length ? mod.owners : cfg.members.filter(x => (x.modules || []).includes(k)).map(x => x.login);
    const who = mod.risk === 'high' ? [...new Set([...owners, ...leads])] : owners;
    if (who.length) for (const p of mod.paths) lines.push(`${anchor(p)} ${at(who)}`);
  }
  if (leads.length) for (const p of cfg.sensitivePaths) lines.push(`${anchor(p)} ${at(leads)}`);
  const text = lines.join('\n') + '\n';
  if (!leads.length) console.log('⚠ team.json chưa có thành viên vai trò "tech-lead" — CODEOWNERS sẽ không có người duyệt bắt buộc.');
  if (o.write) { fs.writeFileSync(path.join(ROOT, '.github/CODEOWNERS'), text); console.log('✓ Đã ghi .github/CODEOWNERS'); } else console.log(text);
}

// ---------------- GitHub Actions entry points ----------------
async function ciSync() {
  const ev = JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8')), name = process.env.GITHUB_EVENT_NAME, cfg = config();
  const view = n => gh(['issue', 'view', String(n), '--json', 'number,title,state,labels,url,assignees,blocking,blockedBy']).catch(() => null);
  const setOn = async (ns, status, onlyFrom) => {
    for (const n of ns) { const i = await view(n); if (i?.state === 'OPEN' && (!onlyFrom || onlyFrom.includes(L.statusOf(i)))) { await setStatus(i, status, cfg); console.log(`#${n} → ${status}`); } }
  };
  if (name === 'issues' && isInboxIssue(ev.issue)) return console.log('inbox issue — bỏ qua');
  if (name === 'issues' && ev.action === 'opened') {
    const b = ev.issue.body || '', pick = h => (b.match(new RegExp(`###\\s*${h}[^\\n]*\\n+([^\\n#][^\\n]*)`, 'i')) || [])[1]?.trim();
    const type = L.TYPES.find(t => L.norm(pick('Loại') || '').startsWith(t));
    const mod = Object.keys(cfg.modules).find(k => L.norm(pick('Module') || '').startsWith(L.norm(k)));
    const pv = L.norm(pick('Mức ưu tiên') || ''), pri = pv.startsWith('cao') ? 'high' : pv.startsWith('trung') ? 'medium' : pv.startsWith('thap') ? 'low' : null;
    const have = (ev.issue.labels || []).map(l => l.name);
    const add = [type && `type:${type}`, mod && `module:${mod}`, pri && `priority:${pri}`, !have.some(l => l.startsWith('status:')) && ((ev.issue.assignees || []).length ? 'status:assigned' : 'status:backlog')].filter(l => l && !have.includes(l));
    if (add.length) await gh(['issue', 'edit', String(ev.issue.number), ...add.flatMap(l => ['--add-label', l])], { json: false });
    return console.log('labels added:', add.join(', ') || 'none');
  }
  if (name === 'issues' && ev.action === 'closed') {
    const i = await view(ev.issue.number);
    const rm = L.statusLabelsToRemove(i?.labels || [], '');
    if (rm.length) await gh(['issue', 'edit', String(ev.issue.number), ...rm.flatMap(l => ['--remove-label', l])], { json: false });
    for (const dep of L.nodes(i?.blocking)) {
      const d = await view(dep.number);
      if (!d || d.state !== 'OPEN') continue;
      const ready = L.nodes(d.blockedBy).every(x => x.state === 'CLOSED' || x.number === ev.issue.number);
      await gh(['issue', 'comment', String(d.number), '--body', `✅ Phụ thuộc #${ev.issue.number} đã ${ev.issue.state_reason === 'not_planned' ? 'bị hủy' : 'hoàn thành'}. ${ready ? `${(d.assignees || []).map(a => '@' + a.login).join(' ')} có thể tiếp tục nhiệm vụ này.` : 'Vẫn còn phụ thuộc khác chưa xong.'}\n<!-- fcdf:dep-resolved:${ev.issue.number} -->`], { json: false });
    }
    return;
  }
  if (name === 'issues' && ev.action === 'reopened') { const i = await view(ev.issue.number); if (i) { await setStatus(i, 'reopened', cfg); console.log(`#${i.number} → reopened`); } return; }
  if (name === 'issues' && ev.action === 'assigned') return setOn([ev.issue.number], 'assigned', ['backlog']);
  if (name === 'pull_request') {
    const pr = ev.pull_request, ns = L.linkedIssues(pr.body || '', pr.head?.ref || '');
    if (['opened', 'reopened', 'ready_for_review', 'edited'].includes(ev.action) && !pr.draft) return setOn(ns, 'in-review', ['backlog', 'assigned', 'reopened', 'in-progress', 'blocked']);
    if (ev.action === 'converted_to_draft') return setOn(ns, 'in-progress');
    if (ev.action === 'closed') {
      const closing = L.linkedIssues(pr.body || '', '', true);
      for (const n of ns.filter(x => !closing.includes(x))) { const i = await view(n); if (i?.state === 'OPEN') await gh(['issue', 'comment', String(n), '--body', pr.merged ? `PR #${pr.number} đã được merge. Nếu nhiệm vụ đã đạt đủ tiêu chí nghiệm thu, người phụ trách hãy chuyển sang Done.` : `PR #${pr.number} đã đóng mà không merge.`], { json: false }); }
      if (!pr.merged) await setOn(ns, 'in-progress', ['in-review', 'changes-requested', 'approved']);
    }
    return;
  }
  if (name === 'pull_request_review') {
    const s = ev.review?.state, pr = ev.pull_request, ns = L.linkedIssues(pr.body || '', pr.head?.ref || '');
    if (s === 'changes_requested') await setOn(ns, 'changes-requested');
    if (s === 'approved') await setOn(ns, 'approved');
  }
}
async function ciPolicy() {
  const ev = JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8')), pr = ev.pull_request, cfg = config();
  const base = `origin/${pr.base.ref}`, rows = [], add = (s, n, d) => rows.push([s, n, d]);
  const files = (git(['diff', '--name-only', `${base}...HEAD`], { soft: true }) || '').split('\n').filter(Boolean);
  const links = L.linkedIssues(pr.body || '', pr.head.ref);
  add(links.length ? 'PASS' : 'FAIL', 'Liên kết nhiệm vụ', links.length ? links.map(n => '#' + n).join(', ') : 'PR phải ghi "Closes #N" (xong hẳn) hoặc "Refs #N" (một phần) trong mục Related Issue.');
  add(L.issueFromBranch(pr.head.ref) ? 'PASS' : 'WARN', 'Tên nhánh', pr.head.ref);
  const f = L.scanDiff(git(['diff', `${base}...HEAD`], { soft: true }) || '');
  add(f.length ? 'FAIL' : 'PASS', 'Secrets', f.length ? f.slice(0, 10).map(x => `${x.file}:${x.line} ${x.rule}`).join('; ') : 'không phát hiện');
  const sens = files.filter(x => L.matchAny(cfg.sensitivePaths, x) || Object.values(cfg.modules).some(m => m.risk === 'high' && L.matchAny(m.paths, x)));
  add(sens.length ? 'WARN' : 'PASS', 'Vùng nhạy cảm', sens.length ? sens.slice(0, 15).join(', ') : 'không');
  if (sens.length && !(pr.labels || []).some(l => l.name === 'risk:high')) {
    await gh(['pr', 'edit', String(pr.number), '--add-label', 'risk:high'], { json: false });
    const leads = techLeads(cfg);
    await gh(['pr', 'comment', String(pr.number), '--body', `⚠️ PR chạm vùng nhạy cảm (${sens.slice(0, 5).join(', ')}). Cần Technical Lead ${leads.map(x => '@' + x).join(' ')} review và phê duyệt trước khi merge.\n<!-- fcdf:risk -->`], { json: false });
  }
  const miss = ['## Related Issue', '## Test Results'].filter(h => !(pr.body || '').includes(h));
  add(miss.length ? 'WARN' : 'PASS', 'Mẫu PR', miss.length ? `thiếu mục: ${miss.join(', ')}` : 'đủ mục chính');
  const table = '| Kết quả | Kiểm tra | Chi tiết |\n|---|---|---|\n' + rows.map(r => `| ${r[0]} | ${r[1]} | ${String(r[2]).replace(/\|/g, '/')} |`).join('\n');
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## FUDII PR policy\n\n${table}\n`);
  console.log(table);
  return rows.some(r => r[0] === 'FAIL') ? 1 : 0;
}
async function ciDaily() {
  const t = today(), cfg = config();
  const issues = await gh(['issue', 'list', '--state', 'open', '--limit', '500', '--json', 'number,title,body,assignees,labels']);
  for (const i of issues) {
    const due = L.parseDeadline(i.body), has = (i.labels || []).some(l => l.name === 'overdue');
    if (due && due < t && !has) {
      await gh(['issue', 'edit', String(i.number), '--add-label', 'overdue'], { json: false });
      await gh(['issue', 'comment', String(i.number), '--body', `⏰ Nhiệm vụ đã quá hạn (${fmtDate(due)}). ${(i.assignees || []).map(a => '@' + a.login).join(' ')} vui lòng cập nhật tiến độ hoặc trao đổi lại deadline với người giao.\n<!-- fcdf:overdue -->`], { json: false });
    } else if (has && (!due || due >= t)) await gh(['issue', 'edit', String(i.number), '--remove-label', 'overdue'], { json: false });
  }
  const prs = await gh(['pr', 'list', '--state', 'open', '--limit', '100', '--json', 'number,isDraft,updatedAt,reviewRequests,comments']);
  for (const p of prs) {
    const who = (p.reviewRequests || []).map(r => '@' + (r.login || r.slug || r.name)).filter(x => x !== '@undefined');
    if (p.isDraft || !who.length || Date.now() - Date.parse(p.updatedAt) < 2 * 864e5) continue;
    if ((p.comments || []).some(c => (c.body || '').includes('<!-- fcdf:review-reminder -->'))) continue;
    await gh(['pr', 'comment', String(p.number), '--body', `👋 ${who.join(' ')} PR này đang chờ review hơn 2 ngày.\n<!-- fcdf:review-reminder -->`], { json: false });
  }
  console.log(`daily done (${t}), techLeads: ${techLeads(cfg).join(',') || 'none'}`);
  if (process.env.FCDF_BRIEFING !== '0') return briefing({});
}

// ---------------- main ----------------
const HELP = `FCDF — FUDII Collaborative Development Framework
node scripts/development/fcdf.mjs <lệnh>
  whoami                         tài khoản, repo, quyền
  inbox [--refresh] [--all]      hộp thư: việc được giao, nhắc tên, PR cần review/sửa
  status [--member login] [--module m]   tiến độ toàn nhóm / một người / một module
  report [daily] [--hours 24|168] [--member login]   báo cáo ngày/tuần + kết quả đồng bộ 17:00
  who <tên>                      tra GitHub username từ tên tiếng Việt / vai trò
  find <từ khóa>                 tìm issue đang mở có thể trùng
  assign --to <login> --title "..." --body-file f.md [--type feature|bug|ui|docs|task|help|question]
         [--module m] [--priority high|medium|low] [--due YYYY-MM-DD] [--blocked-by 12,13] [--issue N]
  start <issue> [--scope "a,b"] [--worktree]   nhận việc + tạo nhánh (kiểm tra trùng/xung đột)
  update <issue> --status <trạng thái> [--note "..."] [--on 12]
  comment <issue|pr> --body "..." [--mention a,b] [--pr]
  depend <issue> --on <issue>[,..]
  handoff <issue> --to <login> [--note "..."]
  precheck [--base main] [--json]  kiểm tra trước khi commit/push/PR
  merge <pr>                     merge khi người có thẩm quyền đã đồng ý trong chat (kiểm tra quyền, CI, review, xung đột, commit)
  briefing [--dry-run] [--member login] [--force]   bản tin 07:30 (GitHub Actions chạy hằng ngày)
  sync [--dry-run]               đồng bộ nhánh nhiệm vụ: checkpoint → push → PR nháp → cập nhật issue
  schedule <install|status|configure|pause|resume|uninstall> [--time HH:MM] [--dry-run]   lịch 17:00 trên máy
  protect [--apply]              (Technical Lead) xem/bật bảo vệ nhánh chính
  doctor                         kiểm tra môi trường
  setup [--project "Tên"]        (Technical Lead) tạo nhãn, GitHub Project
  codeowners [--write]           sinh .github/CODEOWNERS từ team.json
  scan-secrets [--staged | --base <ref>] [files...]
  hook <session-start|prompt|pre-bash|pre-edit|stop|session-end>   (Claude Code hooks)
  ci <sync|policy|daily>         (GitHub Actions)`;

function parseArgs(argv) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { o._.push(a); continue; }
    const [k, v] = a.slice(2).split(/=(.*)/s);
    if (v !== undefined) o[k] = v;
    else if (argv[i + 1] !== undefined && !argv[i + 1].startsWith('--')) o[k] = argv[++i];
    else o[k] = true;
  }
  return o;
}

async function main() {
  const o = parseArgs(process.argv.slice(2)), cmd = o._[0];
  switch (cmd) {
    case 'whoami': { const m = await me(load(), { fresh: !!o.refresh }); const c = config().members.find(x => x.login === m.login); return console.log(`@${m.login} (${c?.name || m.name}) · vai trò: ${c?.role || 'chưa có trong team.json'} · repo ${m.repo} · quyền ${m.permission} · nhánh ${currentBranch() || '-'}`); }
    case 'inbox': case 'my-tasks': return cmdInbox(o);
    case 'status': case 'report': return cmdStatus(o);
    case 'who': return cmdWho(o);
    case 'find': return cmdFind(o);
    case 'assign': return cmdAssign(o);
    case 'start': return cmdStart(o);
    case 'update': return cmdUpdate(o);
    case 'comment': return cmdComment(o);
    case 'depend': return cmdDepend(o);
    case 'handoff': return cmdHandoff(o);
    case 'precheck': return cmdPrecheck(o);
    case 'doctor': return cmdDoctor();
    case 'merge': return cmdMerge(o);
    case 'protect': return cmdProtect(o);
    case 'briefing': return briefing(o);
    case 'sync': return syncRun(o);
    case 'schedule': return schedule(o);
    case 'setup': return cmdSetup(o);
    case 'codeowners': return cmdCodeowners(o);
    case 'scan-secrets': {
      const f = o._.length > 1 ? o._.slice(1).flatMap(p => (L.isSecretFile(p) ? [{ file: p, line: 0, rule: 'secret-file', preview: 'file' }] : L.scanText(fs.readFileSync(p, 'utf8'), p)))
        : L.scanDiff(git(o.staged ? ['diff', '--cached'] : ['diff', `${o.base || 'origin/' + config().baseBranch}...HEAD`], { soft: true }) || '');
      console.log(f.length ? f.map(x => `${x.file}:${x.line} ${x.rule} ${x.preview}`).join('\n') : 'Không phát hiện secret.');
      return f.length ? 1 : 0;
    }
    case 'hook': {
      const input = await readStdin();
      try {
        const h = { 'session-start': hookSessionStart, prompt: hookPrompt, 'pre-bash': hookPreBash, 'pre-edit': hookPreEdit, stop: hookStop, 'session-end': hookSessionEnd }[o._[1]];
        if (h) await h(input);
      } catch (e) { if (['pre-bash', 'pre-edit'].includes(o._[1])) throw e; } // never break a session because of a sync problem
      return 0;
    }
    case 'ci': return { sync: ciSync, policy: ciPolicy, daily: ciDaily }[o._[1]]?.();
    default: return console.log(HELP);
  }
}

main().then(code => process.exit(typeof code === 'number' ? code : 0), e => {
  console.log(e instanceof Refused ? `⛔ ${e.message}` : `❌ ${e.message}`);
  process.exit(e instanceof Refused ? e.code : 1);
});
