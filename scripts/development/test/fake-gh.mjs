// Test double for the `gh` CLI (only the subset fcdf.mjs uses). NOT a GitHub emulator.
// Shared "GitHub" state: JSON file at $FAKE_GH_STATE. Acting user: $FAKE_GH_USER.
// $FAKE_GH_MODE=offline|ratelimit|auth simulates failures; $FAKE_GH_RACE_USER grabs the issue at the same time as us.
import fs from 'node:fs';

const S = process.env.FAKE_GH_STATE, me = process.env.FAKE_GH_USER;
const a = process.argv.slice(2);
const sleep = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const retry = fn => { for (let i = 0; ; i++) { try { return fn(); } catch (e) { if (i > 50) throw e; sleep(10); } } };
// fcdf runs read-only gh calls in parallel: read with retry, write atomically and only when data changes.
const st = retry(() => JSON.parse(fs.readFileSync(S, 'utf8')));
fs.appendFileSync(S + '.calls', `${me}: ${a.join(' ')}\n`);
const MUTATES = ['create', 'edit', 'comment', 'close', 'merge'].includes(a[1]);
const save = () => { if (!MUTATES) return; const t = `${S}.${process.pid}`; fs.writeFileSync(t, JSON.stringify(st, null, 1)); retry(() => fs.renameSync(t, S)); };
const die = msg => { save(); process.stderr.write(msg + '\n'); process.exit(1); };
const out = x => { save(); process.stdout.write(typeof x === 'string' ? x + '\n' : JSON.stringify(x)); process.exit(0); };
if (process.env.FAKE_GH_MODE === 'offline') die('error connecting to api.github.com\ncheck your internet connection or https://githubstatus.com');
if (process.env.FAKE_GH_MODE === 'auth') die('HTTP 401: Bad credentials (https://api.github.com/graphql)\nTry authenticating with:  gh auth login');
if (process.env.FAKE_GH_MODE === 'ratelimit') die('GraphQL: API rate limit exceeded for user ID 1. (HTTP 403)');

const flag = n => { const i = a.indexOf(n); return i >= 0 ? a[i + 1] : undefined; };
const flags = n => a.flatMap((x, i) => (x === n ? [a[i + 1]] : []));
const perm = st.users[me]?.permission || 'READ';
const canTriage = perm !== 'READ';
const tick = () => new Date(Date.parse('2026-12-04T01:00:00Z') + (st.clock = (st.clock || 0) + 60e3)).toISOString();
const url = (k, n) => `https://github.com/${st.repo}/${k}/${n}`;
const issue = n => st.issues.find(i => i.number === Number(n)) || die(`GraphQL: Could not resolve to an issue or pull request with the number of ${n}. (repository.issue)`);
const pr = n => st.prs.find(p => p.number === Number(n)) || die('no pull requests found');
const issueOut = i => ({
  ...i, url: url('issues', i.number), author: { login: i.author }, assignees: i.assignees.map(login => ({ login })), labels: i.labels.map(name => ({ name })),
  blockedBy: i.blockedBy.map(n => ({ number: n, state: issue(n).state, title: issue(n).title })),
  blocking: st.issues.filter(x => x.blockedBy.includes(i.number)).map(x => ({ number: x.number, state: x.state })),
  comments: st.comments.filter(c => c.issue === i.number).map(c => ({ author: { login: c.author }, body: c.body })),
});
const prOut = p => ({ mergeable: 'MERGEABLE', mergeStateStatus: 'CLEAN', headRefOid: 'sha-' + p.number, baseRefName: 'main', ...p, statusCheckRollup: p.checks || [], latestReviews: (p.reviews || []).map(r => ({ author: { login: r.by }, state: r.state })), url: url('pull', p.number), author: { login: p.author }, files: p.files.map(path => ({ path })), reviewRequests: (p.reviewRequests || []).map(login => ({ login })), comments: st.comments.filter(c => c.pr === p.number), closingIssuesReferences: [] });
const body = () => (flag('--body-file') ? fs.readFileSync(flag('--body-file'), 'utf8') : flag('--body') || flag('--comment') || '');
const needLabel = l => st.labels.includes(l) || die(`could not add label: '${l}' not found`);
const search = (s = '') => {
  const conds = [];
  s.replace(/(review-requested|merged|closed):(>=)?(\S+)/g, (_, k, ge, v) => conds.push([k, v]));
  const text = s.replace(/\S+:\S+/g, '').trim().toLowerCase();
  return x => conds.every(([k, v]) => (k === 'review-requested' ? (x.reviewRequests || []).includes(v) : k === 'merged' ? x.mergedAt >= v : x.closedAt >= v))
    && (!text || text.split(/\s+/).every(t => `${x.title} ${x.body}`.toLowerCase().includes(t)));
};

const [g, s] = a;
if (g === '--version') out('gh version 0.0.0-fake (test double)');
if (g === 'api') {
  const p = a[1];
  if (p === 'user') out({ login: me, name: st.users[me]?.name || me });
  if (/branches\/[^/]+\/protection/.test(p)) die('gh: Branch not protected (HTTP 404)');
  if (/assignees/.test(p)) out(Object.keys(st.users).filter(u => st.users[u].permission !== 'READ'));
  const ev = p.match(/issues\/(\d+)\/events/);
  if (ev) out((st.events || []).filter(e => e.issue === Number(ev[1])));
  die(`HTTP 404: Not Found (${p})`);
}
if (g === 'repo' && s === 'view') out({ nameWithOwner: st.repo, viewerPermission: perm, defaultBranchRef: { name: 'main' }, url: `https://github.com/${st.repo}` });
if (g === 'label' && s === 'list') out(st.labels.map(name => ({ name })));
if (g === 'label' && s === 'create') { if (perm === 'READ' || perm === 'TRIAGE') die('HTTP 403: Must have admin rights to Repository.'); if (!st.labels.includes(a[2])) st.labels.push(a[2]); out(''); }
if (g === 'label' && s === 'edit') { const to = flag('--name'); st.labels = st.labels.map(l => (l === a[2] ? to : l)); st.issues.forEach(i => { i.labels = i.labels.map(l => (l === a[2] ? to : l)); }); out(''); }
if (g === 'project') die(`unknown command "${s}" for "gh project" (test double: no project configured)`);

if (g === 'issue' && s === 'list') {
  const state = (flag('--state') || 'open').toUpperCase(), as = flag('--assignee'), mention = flag('--mention'), labels = flags('--label');
  out(st.issues.filter(i => (state === 'ALL' || i.state === state) && (!as || i.assignees.includes(as)) && (!mention || [i.body, ...st.comments.filter(c => c.issue === i.number).map(c => c.body)].join(' ').includes('@' + mention))
    && labels.every(l => i.labels.includes(l)) && search(flag('--search'))(i)).slice(0, Number(flag('--limit') || 30)).map(issueOut));
}
if (g === 'issue' && s === 'view') out(issueOut(issue(a[2])));
if (g === 'issue' && s === 'create') {
  const n = st.issues.length + 1; // tests give PRs numbers >= 50
  const i = { number: n, title: flag('--title'), body: body(), author: me, state: 'OPEN', stateReason: null, assignees: [], labels: [], blockedBy: [], createdAt: tick(), updatedAt: tick(), closedAt: null };
  if (canTriage) { // GitHub silently drops assignees/labels for users without triage permission
    i.assignees = flags('--assignee');
    i.labels = flags('--label').filter(needLabel);
    i.blockedBy = (flag('--blocked-by') || '').split(',').filter(Boolean).map(Number);
  }
  st.issues.push(i);
  out(url('issues', n));
}
if (g === 'issue' && s === 'edit') {
  const i = issue(a[2]);
  if (!canTriage) die('GraphQL: ' + me + ' does not have the correct permissions to execute `UpdateIssue` (HTTP 403)');
  for (const l of flags('--add-assignee')) { if (!i.assignees.includes(l)) i.assignees.push(l); if (l === me && process.env.FAKE_GH_RACE_USER && !i.assignees.includes(process.env.FAKE_GH_RACE_USER)) i.assignees.push(process.env.FAKE_GH_RACE_USER); }
  i.assignees = i.assignees.filter(l => !flags('--remove-assignee').includes(l));
  for (const l of flags('--add-label')) { needLabel(l); if (!i.labels.includes(l)) { i.labels.push(l); (st.events ||= []).push({ issue: i.number, event: 'labeled', label: { name: l }, actor: { login: me } }); } }
  i.labels = i.labels.filter(l => !flags('--remove-label').includes(l));
  for (const d of flags('--add-blocked-by')) if (!i.blockedBy.includes(Number(d))) i.blockedBy.push(Number(d));
  i.updatedAt = tick();
  out(url('issues', i.number));
}
if (g === 'issue' && s === 'comment') {
  const i = issue(a[2]);
  if (a.includes('--edit-last')) { const c = st.comments.filter(x => x.issue === i.number && x.author === me).pop() || die('no comments found for current user'); c.body = body(); c.edited = (c.edited || 0) + 1; }
  else st.comments.push({ issue: i.number, author: me, body: body() });
  i.updatedAt = tick(); out(url('issues', i.number) + '#comment');
}
if (g === 'issue' && s === 'close') {
  const i = issue(a[2]);
  if (!canTriage && i.author !== me) die('GraphQL: does not have the correct permissions to execute `CloseIssue` (HTTP 403)');
  Object.assign(i, { state: 'CLOSED', stateReason: flag('--reason') === 'not planned' ? 'NOT_PLANNED' : 'COMPLETED', closedAt: tick(), updatedAt: tick() });
  if (flag('--comment')) st.comments.push({ issue: i.number, author: me, body: flag('--comment') });
  out('');
}
if (g === 'pr' && s === 'list') {
  const state = (flag('--state') || 'open').toUpperCase(), au = flag('--author'), head = flag('--head');
  out(st.prs.filter(p => p.state === state && (!au || p.author === au) && (!head || p.headRefName === head) && search(flag('--search'))(p)).slice(0, Number(flag('--limit') || 30)).map(prOut));
}
if (g === 'pr' && s === 'view') out(prOut(pr(a[2])));
if (g === 'pr' && s === 'create') {
  const n = 100 + st.prs.filter(p => p.number >= 100).length;
  st.prs.push({ number: n, title: flag('--title'), body: body(), author: me, headRefName: flag('--head'), baseRefName: flag('--base') || 'main', isDraft: a.includes('--draft'), state: 'OPEN', reviewDecision: '', files: [], labels: [], updatedAt: tick(), mergedAt: null });
  out(url('pull', n));
}
if (g === 'pr' && s === 'merge') {
  const p = pr(a[2]);
  if (perm === 'READ' || perm === 'TRIAGE') die('GraphQL: ' + me + ' does not have the correct permissions to execute `MergePullRequest` (HTTP 403)');
  if (a.includes('--admin')) die('fake gh: --admin is never expected from FCDF');
  if (flag('--match-head-commit') !== prOut(p).headRefOid) die('GraphQL: Head branch was modified. Review and try the merge again. (mergePullRequest)');
  if (p.state !== 'OPEN') die('GraphQL: Pull request is not open (mergePullRequest)');
  Object.assign(p, { state: 'MERGED', mergedAt: tick(), mergedBy: me });
  for (const [, n] of String(p.body || '').matchAll(/\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)\b:?\s*#(\d+)/gi)) { const i = st.issues.find(x => x.number === Number(n)); if (i) Object.assign(i, { state: 'CLOSED', stateReason: 'COMPLETED', closedAt: tick() }); }
  out('');
}
if (g === 'pr' && s === 'comment') { pr(a[2]); st.comments.push({ pr: Number(a[2]), author: me, body: body() }); out(''); }
if (g === 'pr' && s === 'edit') { const p = pr(a[2]); for (const l of flags('--add-label')) { needLabel(l); (p.labels ||= []).push(l); } out(''); }
die(`fake gh: unsupported command: ${a.join(' ')}`);
