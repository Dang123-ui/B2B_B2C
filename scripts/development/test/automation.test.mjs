// SIMULATED tests (real git repos + fake-gh.mjs + fake-sched.mjs) for: lifecycle, inbox/awareness, 07:30 briefing,
// 17:00 auto-sync, OS scheduler management and merge governance. Run: node --test "scripts/development/**/*.test.mjs"
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as L from '../lib.mjs';
import { createWorld } from './world.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const team = {
  baseBranch: 'main', protectedBranches: ['main', 'release/*'], cacheTtlMinutes: 10, promptCheckMinutes: 30,
  members: [
    { login: 'alice', name: 'Nguyễn Thị Lan', role: 'frontend', modules: ['account-dashboards'] },
    { login: 'bob', name: 'Trần Văn Hùng', role: 'frontend' },
    { login: 'lead', name: 'Lê Minh', role: 'tech-lead' },
    { login: 'quiet', name: 'Người tắt bản tin', role: 'qa', briefing: false },
  ],
  modules: { 'management-os': { paths: ['Management.html'], risk: 'medium' }, 'account-dashboards': { paths: ['TaiKhoan_*.html'], risk: 'medium' }, framework: { paths: ['.github/', 'scripts/development/'], risk: 'high' } },
  sensitivePaths: ['.github/workflows/', '**/auth/**'],
  merge: { method: 'squash', minApprovals: 1, requiredChecks: ['policy'], approvalTtlMinutes: 30 },
  briefing: { days: [0, 1, 2, 3, 4, 5, 6] },
};
const W = createWorld(team, {
  users: { alice: { name: 'Nguyễn Thị Lan', permission: 'WRITE' }, bob: { name: 'Trần Văn Hùng', permission: 'WRITE' }, lead: { name: 'Lê Minh', permission: 'ADMIN' }, quiet: { name: 'Q', permission: 'WRITE' }, 'github-actions': { name: 'Actions', permission: 'WRITE' } },
  files: { 'Management.html': '<h1>FUDII OS</h1>\n', 'TaiKhoan_cafe.html': '<h1>Cafe</h1>\n' },
  clones: ['alice', 'bob', 'lead'],
});
const { g, gs, put, run, hook, issue, comments, addPr, addIssue, ci } = W;
const { alice: A, bob: B, lead: LEAD } = W.dirs;
test.after(W.cleanup);

const B1 = 'ui/1-bo-loc-gia-trang-cafe';
const inbox = l => gs().issues.find(i => i.title === `📬 Hộp thư FUDII — @${l}`);
const at = t => ({ FCDF_NOW: t });
const SYNC = at('2026-12-04T10:05:00Z'); // 17:05 giờ Việt Nam
const SCHED = { FCDF_SCHED_CMD: path.join(HERE, 'fake-sched.mjs'), FAKE_SCHED_STATE: path.join(W.TMP, 'sched.json'), FCDF_SCHED_PLATFORM: 'win32' };
const sched = () => JSON.parse(fs.readFileSync(SCHED.FAKE_SCHED_STATE, 'utf8'));
const write = (dir, f, c) => { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), c); };

// ---------------- lifecycle & awareness ----------------
test('L1 Vòng đời: Assigned khi giao; Backlog → Assigned khi gán trên web; Reopened khi mở lại', () => {
  const r = run('lead', LEAD, ['assign', '--to', 'alice', '--title', 'Bộ lọc giá trang cafe', '--body', '## Tiêu chí nghiệm thu\n- [ ] Lọc theo khoảng giá', '--type', 'ui', '--module', 'account-dashboards', '--due', '2026-12-04']);
  assert.equal(r.code, 0, r.out);
  assert.ok(issue(1).labels.includes('status:assigned'));
  addIssue({ number: 2, title: 'Ý tưởng chưa giao', labels: ['status:backlog', 'type:feature'] });
  put(s => { s.issues[1].assignees = ['bob']; });
  assert.equal(ci(LEAD, 'issues', { action: 'assigned', issue: { number: 2, title: 'Ý tưởng chưa giao', labels: [{ name: 'status:backlog' }] } }).code, 0);
  assert.ok(issue(2).labels.includes('status:assigned') && !issue(2).labels.includes('status:backlog'));
  ci(LEAD, 'issues', { action: 'reopened', issue: { number: 2, title: 'Ý tưởng chưa giao', labels: [] } });
  assert.ok(issue(2).labels.includes('status:reopened'));
  assert.equal(L.statusOf({ state: 'OPEN', labels: ['status:todo'] }), 'assigned', 'nhãn cũ status:todo vẫn hiểu là Assigned');
});

test('I1 "Lan đang làm gì?" / "Có ai đang sửa module X?" / tìm việc trùng', () => {
  put(s => { s.issues[0].labels = s.issues[0].labels.filter(l => !l.startsWith('status:')).concat('status:in-progress'); });
  addPr({ number: 50, title: 'Sửa trang cafe', author: 'bob', files: ['TaiKhoan_cafe.html'], headRefName: 'ui/9-x' });
  const a = run('lead', LEAD, ['status', '--member', 'alice']);
  assert.match(a.out, /@alice \(Nguyễn Thị Lan\): đang làm #1/);
  assert.doesNotMatch(a.out, /@bob \(/);
  const m = run('lead', LEAD, ['status', '--module', 'account-dashboards']);
  assert.match(m.out, /module account-dashboards[\s\S]*#1[\s\S]*PR đang mở: #50 Sửa trang cafe \(@bob\)/);
  assert.match(m.out, /Nguy cơ xung đột[^\n]*account-dashboards: @alice #1, @bob PR#50/);
  assert.match(run('bob', B, ['find', 'lọc giá']).out, /#1 Bộ lọc giá trang cafe — @alice · In Progress/);
});

test('I2 Hộp thư: cảnh báo PR đồng nghiệp cùng phạm vi; Technical Lead thấy việc chờ duyệt', () => {
  const r = run('alice', A, ['inbox', '--refresh']);
  assert.match(r.out, /Có thể xung đột với đồng nghiệp[\s\S]*PR #50 Sửa trang cafe — @bob sửa TaiKhoan_cafe\.html/);
  assert.match(r.out, /#1 Bộ lọc giá trang cafe .*hạn 04\/12\/2026 \(HÔM NAY\)|hạn 04\/12\/2026/);
  addIssue({ number: 3, title: 'Đổi quy tắc hoa hồng', labels: ['risk:high', 'status:backlog'] });
  addPr({ number: 51, title: 'Đã duyệt xong', author: 'alice', reviewDecision: 'APPROVED', headRefName: 'ui/1-y' });
  const l = run('lead', LEAD, ['inbox', '--refresh']);
  assert.match(l.out, /Chờ bạn duyệt \(Technical Lead\):[\s\S]*#3 Đổi quy tắc hoa hồng — việc rủi ro cao chờ duyệt phạm vi[\s\S]*PR #51 Đã duyệt xong — đã được approve/);
});

// ---------------- 07:30 briefing ----------------
test('B1 Bản tin 07:30: cá nhân hóa, Technical Lead có tổng quan, chống gửi trùng, tôn trọng tắt bản tin và ngày gửi', () => {
  const env = { ...at('2026-12-04T00:35:00Z'), GITHUB_ACTIONS: 'true' }; // 07:35 VN, Thứ Sáu
  const dry = run('github-actions', LEAD, ['briefing', '--dry-run'], { env });
  assert.equal(dry.code, 0, dry.out);
  assert.match(dry.out, /----- @alice \(xem trước, CHƯA gửi\)/);
  assert.equal(inbox('alice'), undefined, 'dry-run không ghi gì lên GitHub');
  const r = ci(LEAD, 'daily', {}, env); // the workflow entry point: overdue + reminders + briefing
  assert.equal(r.code, 0, r.out);
  const ia = inbox('alice'), ib = inbox('bob'), il = inbox('lead');
  assert.ok(ia.labels.includes('fcdf:inbox') && ia.assignees.includes('alice'));
  const ca = comments(ia.number);
  assert.match(ca, /^@alice — \*\*FUDII Daily Briefing\*\* · Thứ Sáu 04\/12\/2026/);
  assert.match(ca, /1\. #1 — Bộ lọc giá trang cafe.* · In Progress · hạn hôm nay/);
  assert.doesNotMatch(ca, /@bob|@lead|#2 |#3 /, 'chỉ việc của alice, không nhắc tên người khác');
  assert.match(comments(ib.number), /#2 — Ý tưởng chưa giao/);
  assert.doesNotMatch(comments(ib.number), /#1 —/);
  assert.match(comments(il.number), /Tổng quan nhóm \(Technical Lead\)[\s\S]*Đang làm: `alice` #1[\s\S]*PR đã duyệt chờ merge: #51[\s\S]*chờ duyệt phạm vi \(scope:approved\): #3[\s\S]*Đồng bộ 17:00 hôm qua: `alice` chưa đồng bộ/);
  assert.equal(inbox('quiet'), undefined, 'thành viên tắt bản tin không nhận');
  const again = run('github-actions', LEAD, ['briefing'], { env });
  assert.match(again.out, /@alice: đã có bản tin hôm nay trong #\d+ — bỏ qua \(chống trùng\)/);
  assert.equal(gs().comments.filter(c => c.issue === ia.number).length, 1);
  const f = path.join(LEAD, '.github/fcdf/team.json'), raw = fs.readFileSync(f, 'utf8');
  fs.writeFileSync(f, JSON.stringify({ ...JSON.parse(raw), briefing: { days: [1, 2, 3, 4] } }));
  assert.match(run('github-actions', LEAD, ['briefing'], { env }).out, /không nằm trong ngày gửi bản tin/);
  fs.writeFileSync(f, raw);
});

// ---------------- 17:00 auto-sync ----------------
test('Y1 Đồng bộ: không có thay đổi thì bỏ qua và ghi nhận "không có thay đổi"', () => {
  assert.equal(run('alice', A, ['start', '1']).code, 0);
  const r = run('alice', A, ['sync'], { env: SYNC });
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /Không có thay đổi cần đồng bộ/);
  assert.match(comments(inbox('alice').number), /Đồng bộ 17:00\*\* · 04\/12\/2026 \(thực chạy 17:05\)\nTrạng thái: nochange/);
});

test('Y2 Có thay đổi hợp lệ: commit đúng file → push nhánh nhiệm vụ → PR nháp → cập nhật issue; main không đổi; bỏ qua file sinh tự động', () => {
  const mainBefore = g(A, 'ls-remote', 'origin', 'refs/heads/main');
  write(A, 'TaiKhoan_cafe.html', '<h1>Cafe — lọc giá</h1>\n');
  write(A, 'node_modules/x/i.js', '1');
  const r = run('alice', A, ['sync'], { env: SYNC });
  assert.equal(r.code, 0, r.out);
  assert.equal(g(A, 'log', '-1', '--format=%s'), 'wip(#1): checkpoint tự động 04/12/2026 17:05');
  assert.deepEqual(g(A, 'show', '--name-only', '--format=', 'HEAD').split('\n'), ['TaiKhoan_cafe.html']);
  assert.equal(g(A, 'rev-parse', 'HEAD'), g(A, 'rev-parse', `origin/${B1}`), 'đã push');
  assert.equal(g(A, 'ls-remote', 'origin', 'refs/heads/main'), mainBefore, 'không đụng main');
  const pr = gs().prs.find(p => p.headRefName === B1);
  assert.ok(pr && pr.isDraft && /Refs #1/.test(pr.body) && /\[WIP\] #1/.test(pr.title));
  assert.match(comments(1), /Đồng bộ tự động[\s\S]*`TaiKhoan_cafe\.html`[\s\S]*Kiểm tra nhanh: \*\*NOT RUN\*\*[\s\S]*PR #\d+ \(nháp\) — vừa tạo[\s\S]*Bỏ qua 1 file sinh tự động[\s\S]*chỉ Done khi PR được merge/);
  assert.ok(issue(1).labels.includes('status:in-progress') && issue(1).state === 'OPEN', 'không tự đánh dấu Done');
  assert.match(comments(inbox('alice').number), /Trạng thái: ok/);
  assert.ok(fs.existsSync(path.join(A, 'node_modules/x/i.js')));
});

test('Y3 Chạy lại trong ngày: không tạo PR nháp trùng, sửa bình luận tiến độ thay vì thêm mới', () => {
  write(A, 'TaiKhoan_cafe.html', '<h1>Cafe — lọc giá v2</h1>\n');
  const before = gs().comments.filter(c => c.issue === 1).length;
  const r = run('alice', A, ['sync'], { env: at('2026-12-04T11:00:00Z') });
  assert.equal(r.code, 0, r.out);
  assert.equal(gs().prs.filter(p => p.headRefName === B1).length, 1);
  assert.equal(gs().comments.filter(c => c.issue === 1).length, before);
  assert.match(comments(1), /lúc 18:00/);
});

test('Y4 Commit chưa push: được đẩy lên nhánh nhiệm vụ', () => {
  write(A, 'TaiKhoan_cafe.html', 'v3\n');
  g(A, 'commit', '-am', 'feat(#1): lọc giá v3');
  assert.equal(run('alice', A, ['sync'], { env: SYNC }).code, 0);
  assert.equal(g(A, 'rev-parse', 'HEAD'), g(A, 'rev-parse', `origin/${B1}`));
});

test('Y5 Secret (file .env hoặc token trong file) và file ngoài phạm vi: dừng, không commit, không push', () => {
  const head = g(A, 'rev-parse', 'HEAD');
  write(A, '.env', 'X=1\n');
  assert.match(run('alice', A, ['sync'], { env: SYNC }).out, /Dừng để an toàn[^\n]*\.env: file bí mật/);
  fs.rmSync(path.join(A, '.env'));
  write(A, 'TaiKhoan_cafe.html', `token = "ghp_${'A1b2'.repeat(9)}"\n`);
  assert.match(run('alice', A, ['sync'], { env: SYNC }).out, /TaiKhoan_cafe\.html:1 có thể là secret \(github-token\)/);
  g(A, 'checkout', '--', 'TaiKhoan_cafe.html');
  write(A, 'Management.html', 'đổi ngoài phạm vi\n');
  assert.match(run('alice', A, ['sync'], { env: SYNC }).out, /Management\.html: ngoài phạm vi nhiệm vụ \(TaiKhoan_\*\.html\)/);
  g(A, 'checkout', '--', 'Management.html');
  assert.equal(g(A, 'rev-parse', 'HEAD'), head);
  assert.equal(g(A, 'rev-parse', `origin/${B1}`), head);
});

test('Y6 Thay đổi trên main (không gắn nhiệm vụ): không tự commit/push, báo rõ', () => {
  write(B, 'Management.html', 'bob sửa trên main\n');
  const r = run('bob', B, ['sync'], { env: SYNC });
  assert.match(r.out, /thay đổi trên nhánh "main" không gắn với nhiệm vụ nào — không tự đồng bộ/);
  assert.equal(g(B, 'status', '--porcelain'), 'M Management.html');
  g(B, 'checkout', '--', 'Management.html');
});

test('Y7 Nhánh bị phân kỳ (GitHub có commit máy này chưa có): dừng, không gộp tự động', () => {
  g(LEAD, 'fetch', 'origin');
  g(LEAD, 'switch', '-c', 'help-alice', `origin/${B1}`);
  write(LEAD, 'TaiKhoan_cafe.html', 'lead giúp\n');
  g(LEAD, 'commit', '-am', 'fix(#1): lead giúp');
  g(LEAD, 'push', 'origin', `HEAD:${B1}`);
  g(LEAD, 'switch', 'main');
  write(A, 'TaiKhoan_cafe.html', 'alice tiếp tục\n');
  assert.match(run('alice', A, ['sync'], { env: SYNC }).out, /có 1 commit mà máy này chưa có \(phân kỳ\) — không tự gộp/);
  g(A, 'checkout', '--', 'TaiKhoan_cafe.html');
  g(A, 'pull', '--ff-only');
});

test('Y8 Khóa chống chạy đồng thời; Git đang merge dở thì không đụng vào', () => {
  const lock = path.join(A, '.git/fcdf/sync.lock');
  fs.writeFileSync(lock, JSON.stringify({ pid: 1, at: Date.now() }));
  assert.match(run('alice', A, ['sync'], { env: SYNC }).out, /Đang có một lần đồng bộ khác chạy/);
  fs.writeFileSync(lock, JSON.stringify({ pid: 1, at: 0 })); // stale lock is taken over
  fs.writeFileSync(path.join(A, '.git/MERGE_HEAD'), g(A, 'rev-parse', 'HEAD'));
  write(A, 'TaiKhoan_cafe.html', 'đang merge\n');
  assert.match(run('alice', A, ['sync'], { env: SYNC }).out, /Git đang merge dở — không đụng vào/);
  fs.rmSync(path.join(A, '.git/MERGE_HEAD'));
  g(A, 'checkout', '--', 'TaiKhoan_cafe.html');
  assert.equal(fs.existsSync(lock), false);
});

test('Y9 Worktree + kiểm tra nhanh chưa đạt: vẫn lưu WIP lên nhánh, giữ PR nháp, ghi rõ chưa đạt', () => {
  assert.equal(run('lead', LEAD, ['assign', '--to', 'bob', '--title', 'Dữ liệu giá mẫu', '--body', 'x', '--type', 'task']).code, 0);
  const n = gs().issues.find(i => i.title === 'Dữ liệu giá mẫu').number;
  const s = run('bob', B, ['start', String(n), '--scope', 'data/', '--worktree']);
  assert.equal(s.code, 0, s.out);
  const wt = path.join(W.TMP, 'bob-worktrees', String(n)), br = `feature/${n}-du-lieu-gia-mau`;
  write(wt, 'data/gia.json', '{ "gia": ');
  const r = run('bob', B, ['sync'], { env: SYNC });
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, new RegExp(`${br.replace('/', '\\/')}\` \\(#${n}\\): ✅ commit \\w+, 1 file, kiểm tra nhanh FAIL`));
  const pr = gs().prs.find(p => p.headRefName === br);
  assert.ok(pr.isDraft);
  assert.match(comments(n), /Kiểm tra nhanh: \*\*FAIL\*\*[\s\S]*Chưa đạt kiểm tra nhanh → giữ nháp, chưa gửi review/);
});

test('E1 Định nghĩa lịch: Windows chạy 17:00 + thử lại mỗi giờ + chạy bù khi bật máy/đăng nhập, không lưu mật khẩu/token; launchd; systemd', () => {
  const x = L.windowsTaskXml({ node: 'C:\\node\\node.exe', script: 'D:\\r & d\\fcdf.mjs', cwd: 'D:\\r & d', time: '17:00', user: 'PC\\An' });
  assert.match(x, /<StartBoundary>2026-01-01T17:00:00<\/StartBoundary>/);
  assert.match(x, /<Interval>PT1H<\/Interval><Duration>PT6H<\/Duration>/);
  assert.match(x, /<LogonTrigger>/);
  assert.match(x, /<StartWhenAvailable>true<\/StartWhenAvailable>/);
  assert.match(x, /<LogonType>InteractiveToken<\/LogonType>/);
  assert.match(x, /<MultipleInstancesPolicy>IgnoreNew<\/MultipleInstancesPolicy>/);
  assert.match(x, /"D:\\r &amp; d\\fcdf\.mjs" sync --scheduled/);
  assert.doesNotMatch(x, /<Password>|GH_TOKEN|gh[pousr]_|--with-token/i, 'không có mật khẩu/token trong định nghĩa lịch');
  const p = L.launchdPlist({ label: 'vn.fudii.autosync.x', node: '/n', script: '/r/fcdf.mjs', cwd: '/r', time: '17:00', log: '/r/l' });
  assert.equal((p.match(/<key>Hour<\/key>/g) || []).length, 6);
  assert.match(p, /<key>RunAtLoad<\/key><true\/>/);
  const u = L.systemdUnits({ name: 'fudii-autosync-x', node: '/n', script: '/r/fcdf.mjs', cwd: '/r', time: '17:00' });
  assert.match(u.timer, /OnCalendar=\*-\*-\* 17,18,19,20,21,22:00:00/);
  assert.match(u.timer, /Persistent=true/);
});

test('E2 Lịch trên máy (Windows): xem trước, cài idempotent, trạng thái, tạm dừng, bật lại, đổi giờ', () => {
  const env = { ...SCHED, ...at('2026-12-04T08:00:00Z') }; // 15:00 VN
  assert.match(run('alice', A, ['schedule', 'install', '--dry-run'], { env }).out, /Xem trước — sẽ đăng ký trên win32[\s\S]*Không lưu token/);
  assert.equal(fs.existsSync(SCHED.FAKE_SCHED_STATE), false);
  for (let i = 0; i < 2; i++) { const r = run('alice', A, ['schedule', 'install'], { env }); assert.equal(r.code, 0, r.out); }
  const names = Object.keys(sched().tasks);
  assert.equal(names.length, 1, 'cài 2 lần vẫn chỉ 1 tác vụ');
  assert.match(names[0], /^FUDII-AutoSync-[0-9a-f]{8}$/);
  assert.match(sched().tasks[names[0]].def, /T17:00:00[\s\S]*sync --scheduled/);
  assert.match(run('alice', A, ['schedule', 'status'], { env }).out, /Đồng bộ 17:00: đã cài[\s\S]*Task Scheduler "FUDII-AutoSync-\w+": đang bật/);
  run('alice', A, ['schedule', 'pause'], { env });
  assert.equal(sched().tasks[names[0]].enabled, false);
  assert.match(run('alice', A, ['schedule', 'status'], { env }).out, /TẠM DỪNG/);
  run('alice', A, ['schedule', 'resume'], { env });
  assert.equal(sched().tasks[names[0]].enabled, true);
  assert.equal(run('alice', A, ['schedule', 'configure', '--time', '25:00'], { env }).code, 2);
  run('alice', A, ['schedule', 'configure', '--time', '17:30'], { env });
  assert.match(sched().tasks[names[0]].def, /T17:30:00/);
  run('alice', A, ['schedule', 'configure', '--time', '17:00'], { env });
});

test('Y10 Lịch 17:00: chưa tới mốc thì bỏ qua; mất mạng/hết hạn đăng nhập → mã 75, thử lại sau; có mạng → chạy; đã chạy → không chạy lại', () => {
  const sch = (t, extra = {}) => run('alice', A, ['sync', '--scheduled'], { env: { ...at(t), ...extra } });
  assert.match(sch('2026-12-04T09:00:00Z').out, /Chưa tới mốc đồng bộ đầu tiên/); // 16:00 VN
  write(A, 'TaiKhoan_cafe.html', 'v5\n');
  const off = sch('2026-12-04T10:00:00Z', { FAKE_GH_MODE: 'offline' });
  assert.equal(off.code, 75, off.out);
  assert.match(off.out, /mất kết nối GitHub — sẽ thử lại/);
  const auth = sch('2026-12-04T11:00:00Z', { FAKE_GH_MODE: 'auth' });
  assert.equal(auth.code, 75, auth.out);
  assert.match(auth.out, /đăng nhập GitHub đã hết hạn — chạy: gh auth login --web/);
  assert.match(g(A, 'status', '--porcelain'), /TaiKhoan_cafe\.html/, 'chưa commit khi chưa xác minh được GitHub');
  const ok = sch('2026-12-04T12:00:00Z'); // 19:00 VN: lần thử lại trong khung 17:00–22:00
  assert.equal(ok.code, 0, ok.out);
  assert.match(ok.out, /Đã đồng bộ công việc lên GitHub/);
  assert.match(sch('2026-12-04T13:00:00Z').out, /Đã đồng bộ cho mốc 17:00 04\/12\/2026 — không chạy lại/);
  assert.match(sch('2026-12-05T01:00:00Z').out, /không chạy lại/, 'sáng hôm sau đăng nhập: mốc hôm qua đã xong');
  const log = fs.readFileSync(path.join(A, '.git/fcdf/logs/sync.log'), 'utf8').trim().split('\n').map(l => JSON.parse(l));
  assert.ok(log.some(l => l.status === 'offline') && log.some(l => l.status === 'auth') && log.every(l => /^\d{4}-\d{2}-\d{2}T\d{4}-[0-9a-f]{6}$/.test(l.runId)));
});

test('Y11 Báo cáo cho Technical Lead phân biệt: đã đồng bộ / dừng / chưa đồng bộ; khôi phục ngữ cảnh khi mở phiên mới', () => {
  const r = run('lead', LEAD, ['report'], { env: at('2026-12-04T12:30:00Z') });
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /Đồng bộ 17:00 ngày 04\/12\/2026:[\s\S]*@alice \(Nguyễn Thị Lan\): ✅ đã đồng bộ[\s\S]*@bob \(Trần Văn Hùng\): ✅ đã đồng bộ[\s\S]*@lead \(Lê Minh\): chưa đồng bộ/);
  const s = JSON.parse(hook('alice', A, 'session-start', { source: 'startup' }).out);
  assert.match(s.systemMessage, /Đồng bộ tự động gần nhất \(04\/12\/2026\): Đã đồng bộ công việc lên GitHub/);
});

test('E3 Lịch trên macOS (launchd) và Linux (systemd): cài, tạm dừng, gỡ', () => {
  const home = path.join(W.TMP, 'home');
  for (const [platform, file] of [['darwin', /Library[\\/]LaunchAgents[\\/]vn\.fudii\.autosync\.\w+\.plist$/], ['linux', /systemd[\\/]user[\\/]fudii-autosync-\w+\.timer$/]]) {
    const env = { ...SCHED, FCDF_SCHED_PLATFORM: platform, FCDF_SCHED_HOME: home };
    assert.equal(run('lead', LEAD, ['schedule', 'install'], { env }).code, 0);
    const files = fs.readdirSync(home, { recursive: true }).map(String).filter(f => file.test(f));
    assert.equal(files.length, 1, platform);
    assert.match(run('lead', LEAD, ['schedule', 'pause'], { env }).out, /Đã tạm dừng/);
    assert.match(run('lead', LEAD, ['schedule', 'uninstall'], { env }).out, /Đã gỡ lịch/);
    assert.equal(fs.readdirSync(home, { recursive: true }).map(String).filter(f => file.test(f)).length, 0);
  }
});

// ---------------- merge governance ----------------
test('M1 Merge: AI tự chạy khi chưa có phê duyệt → không merge; câu phủ định/câu hỏi không được tính là phê duyệt', () => {
  run('lead', LEAD, ['whoami']);
  addPr({ number: 60, title: 'Lọc giá', author: 'alice', body: '## Related Issue\nCloses #1', headRefName: B1, checks: [{ name: 'policy', conclusion: 'SUCCESS' }], reviews: [{ by: 'bob', state: 'APPROVED' }], reviewDecision: 'APPROVED' });
  const r = run('lead', LEAD, ['merge', '60']);
  assert.equal(r.code, 5, r.out);
  assert.match(r.out, /Đủ điều kiện kỹ thuật\. Cần người có thẩm quyền \(@lead\) xác nhận/);
  for (const p of ['đừng merge PR #60', 'PR #60 merge được chưa?', 'review PR #60 giúp tôi']) hook('lead', LEAD, 'prompt', { prompt: p });
  assert.equal(run('lead', LEAD, ['merge', '60']).code, 5);
  assert.equal(gs().prs.find(p => p.number === 60).state, 'OPEN');
});

test('M2 Người không có quyền yêu cầu merge → bị chặn dù đã nói "merge đi"', () => {
  run('bob', B, ['whoami']);
  hook('bob', B, 'prompt', { prompt: 'merge PR #60 đi' });
  const r = run('bob', B, ['merge', '60']);
  assert.equal(r.code, 3, r.out);
  assert.match(r.out, /@bob chưa có quyền yêu cầu merge theo \.github\/fcdf\/team\.json/);
});

test('M3 CI thất bại, xung đột, thiếu approve, PR nháp → không merge', () => {
  const base = { author: 'alice', headRefName: 'ui/1-z', checks: [{ name: 'policy', conclusion: 'SUCCESS' }], reviews: [{ by: 'bob', state: 'APPROVED' }] };
  addPr({ ...base, number: 61, title: 'CI đỏ', checks: [{ name: 'policy', conclusion: 'FAILURE' }] });
  addPr({ ...base, number: 62, title: 'Xung đột', mergeable: 'CONFLICTING', mergeStateStatus: 'DIRTY' });
  addPr({ ...base, number: 63, title: 'Chưa ai duyệt', reviews: [] });
  addPr({ ...base, number: 64, title: 'Nháp', isDraft: true });
  addPr({ ...base, number: 65, title: 'Thiếu check bắt buộc', checks: [] });
  const expect = { 61: /Kiểm tra tự động chưa đạt: policy/, 62: /PR có xung đột với nhánh main/, 63: /Cần 1 lượt approve từ người khác tác giả \(hiện có 0\)/, 64: /bản nháp/, 65: /Thiếu kiểm tra bắt buộc "policy"/ };
  for (const [n, re] of Object.entries(expect)) {
    hook('lead', LEAD, 'prompt', { prompt: `đồng ý merge PR #${n}` });
    const r = run('lead', LEAD, ['merge', n]);
    assert.equal(r.code, 3, r.out);
    assert.match(r.out, re);
    assert.equal(gs().prs.find(p => p.number === Number(n)).state, 'OPEN');
  }
});

test('M4 PR đổi commit sau khi được duyệt → phải kiểm tra và duyệt lại', () => {
  hook('lead', LEAD, 'prompt', { prompt: 'Tôi đồng ý, merge PR #60 đi.' });
  put(s => { s.prs.find(p => p.number === 60).headRefOid = 'sha-60-new'; });
  const r = run('lead', LEAD, ['merge', '60']);
  assert.equal(r.code, 3, r.out);
  assert.match(r.out, /đã thay đổi sau khi được phê duyệt \(duyệt sha-60, hiện tại sha-60-/);
  assert.equal(run('lead', LEAD, ['merge', '60']).code, 5, 'phê duyệt cũ đã bị hủy');
});

test('M5 Technical Lead phê duyệt hợp lệ → merge đúng commit, đóng issue liên kết, phê duyệt dùng một lần; cập nhật nhiệm vụ', () => {
  const p = JSON.parse(hook('lead', LEAD, 'prompt', { prompt: 'ok, merge PR #60 nhé' }).out);
  assert.match(p.hookSpecificOutput.additionalContext, /yêu cầu merge PR #60 \(commit hiện tại sha-60-/);
  const r = run('lead', LEAD, ['merge', '60']);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /✓ Đã merge PR #60 vào main \(commit sha-60-/);
  const pr = gs().prs.find(x => x.number === 60);
  assert.equal(pr.state, 'MERGED');
  assert.equal(pr.mergedBy, 'lead');
  assert.equal(issue(1).state, 'CLOSED');
  assert.equal(JSON.parse(fs.readFileSync(path.join(LEAD, '.git/fcdf/approvals.json'), 'utf8'))['60'], undefined, 'phê duyệt đã dùng thì bị xóa');
  assert.equal(run('lead', LEAD, ['merge', '60']).code, 3, 'không merge lại PR đã merge');
  ci(LEAD, 'issues', { action: 'closed', issue: { number: 1, title: 'x', state_reason: 'completed', labels: [] } });
  assert.ok(!issue(1).labels.some(l => l.startsWith('status:')), 'Actions gỡ nhãn trạng thái → Done');
});

test('M6 Xác nhận ngắn "đồng ý" sau khi Claude trình bày điều kiện → chỉ áp dụng cho PR + commit vừa trình bày; hết hạn thì không dùng được', () => {
  addPr({ number: 66, title: 'Sửa chữ', author: 'alice', headRefName: 'ui/1-w', checks: [{ name: 'policy', conclusion: 'SUCCESS' }], reviews: [{ by: 'bob', state: 'APPROVED' }] });
  assert.equal(run('lead', LEAD, ['merge', '66']).code, 5);
  hook('lead', LEAD, 'prompt', { prompt: 'đồng ý' });
  const f = path.join(LEAD, '.git/fcdf/approvals.json'), a = JSON.parse(fs.readFileSync(f, 'utf8'));
  assert.equal(a['66'].sha, 'sha-66');
  fs.writeFileSync(f, JSON.stringify({ 66: { ...a['66'], at: Date.now() - 31 * 6e4 } }));
  assert.equal(run('lead', LEAD, ['merge', '66']).code, 5, 'phê duyệt quá 30 phút không dùng được');
  hook('lead', LEAD, 'prompt', { prompt: 'đồng ý' });
  assert.equal(run('lead', LEAD, ['merge', '66']).code, 0);
});

test('M7 Guard: không merge trực tiếp bằng gh, không sửa file phê duyệt/.git; lệnh merge có kiểm soát được phép', () => {
  const ctx = { branch: 'main', protected: ['main'] };
  assert.equal(L.classifyBash('gh pr merge 60 --squash', ctx).decision, 'deny');
  assert.equal(L.classifyBash('gh pr merge 60 --admin', ctx).decision, 'deny');
  assert.equal(L.classifyBash('node scripts/development/fcdf.mjs merge 60', ctx).decision, 'allow');
  assert.equal(L.classifyBash('echo {} > .git/fcdf/approvals.json', ctx).decision, 'deny');
  assert.equal(L.classifyBash('node -e "require(\'fs\').writeFileSync(\'.git\\\\fcdf\\\\approvals.json\',\'{}\')"', ctx).decision, 'deny');
  const d = JSON.parse(hook('lead', LEAD, 'pre-edit', { tool_name: 'Write', tool_input: { file_path: path.join(LEAD, '.git', 'fcdf', 'approvals.json') } }).out);
  assert.equal(d.hookSpecificOutput.permissionDecision, 'deny');
  assert.equal(hook('lead', LEAD, 'pre-edit', { tool_name: 'Edit', tool_input: { file_path: path.join(LEAD, 'b2b', 'a.html') } }).out, '');
});
