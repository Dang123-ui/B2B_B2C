// Simulated world shared by FCDF test files: a real bare "origin", one real clone per member (= that member's machine,
// own cache in .git/fcdf) and fake-gh.mjs playing GitHub (one JSON state shared by everyone).
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LABELS } from '../lib.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), DEV = path.dirname(HERE);

export function createWorld(team, { users, files = {}, clones = Object.keys(users).filter(u => u !== 'github-actions') } = {}) {
  const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'fcdf-'));
  const FAKE = path.join(HERE, 'fake-gh.mjs'), STATE = path.join(TMP, 'github.json');
  const g = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: 'pipe' }).trim();
  const gs = () => JSON.parse(fs.readFileSync(STATE, 'utf8'));
  const put = fn => { const s = gs(); fn(s); fs.writeFileSync(STATE, JSON.stringify(s, null, 1)); };
  const ORIGIN = path.join(TMP, 'origin.git'), SEED = path.join(TMP, 'seed');
  g(TMP, 'init', '--bare', '-b', 'main', ORIGIN);
  g(TMP, 'clone', ORIGIN, SEED);
  for (const [f, c] of Object.entries({ ...files, '.github/fcdf/team.json': JSON.stringify(team) })) {
    fs.mkdirSync(path.dirname(path.join(SEED, f)), { recursive: true });
    fs.writeFileSync(path.join(SEED, f), c);
  }
  fs.mkdirSync(path.join(SEED, 'scripts/development'), { recursive: true });
  for (const f of fs.readdirSync(DEV).filter(x => x.endsWith('.mjs') && !x.endsWith('.test.mjs'))) fs.copyFileSync(path.join(DEV, f), path.join(SEED, 'scripts/development', f));
  g(SEED, '-c', 'user.name=seed', '-c', 'user.email=seed@x', 'add', '.');
  g(SEED, '-c', 'user.name=seed', '-c', 'user.email=seed@x', 'commit', '-m', 'seed');
  g(SEED, 'push', 'origin', 'main');
  const clone = who => { const d = path.join(TMP, who); g(TMP, 'clone', ORIGIN, d); g(d, 'config', 'user.name', who); g(d, 'config', 'user.email', `${who}@x`); return d; };
  const dirs = Object.fromEntries(clones.map(u => [u, clone(u)]));
  fs.writeFileSync(STATE, JSON.stringify({
    repo: 'fudii/b2b', users,
    labels: [...LABELS.map(l => l[0]), ...Object.keys(team.modules || {}).map(k => `module:${k}`)], issues: [], prs: [], comments: [], events: [],
  }));
  function run(user, dir, args, { env = {}, input } = {}) {
    const r = spawnSync(process.execPath, [path.join(dir, 'scripts/development/fcdf.mjs'), ...args], { encoding: 'utf8', input, env: { ...process.env, FCDF_GH: FAKE, FAKE_GH_STATE: STATE, FAKE_GH_USER: user, FCDF_TZ: 'Asia/Ho_Chi_Minh', FCDF_DEBUG: '1', FCDF_NO_NOTIFY: '1', ...env } });
    return { code: r.status, out: (r.stdout || '') + (r.stderr || ''), stdout: r.stdout || '' };
  }
  return {
    TMP, STATE, ORIGIN, dirs, g, gs, put, run, clone,
    issue: n => gs().issues.find(i => i.number === n),
    comments: n => gs().comments.filter(c => c.issue === n).map(c => c.body).join('\n'),
    hook: (user, dir, name, payload, env) => { const r = run(user, dir, ['hook', name], { input: JSON.stringify(payload || {}), env }); return { code: r.code, out: r.stdout }; },
    calls: () => { try { return fs.readFileSync(STATE + '.calls', 'utf8').split('\n').length - 1; } catch { return 0; } },
    addPr: p => put(s => s.prs.push({ state: 'OPEN', isDraft: false, reviewDecision: '', updatedAt: '2026-12-04T01:00:00Z', mergedAt: null, files: [], body: '', labels: [], ...p })),
    addIssue: i => put(s => s.issues.push({ body: '', author: 'lead', state: 'OPEN', stateReason: null, assignees: [], labels: [], blockedBy: [], createdAt: '2026-12-04T01:00:00Z', updatedAt: '2026-12-04T01:00:00Z', closedAt: null, ...i })),
    ci: (dir, event, payload, env = {}) => { const f = path.join(TMP, `ev-${Date.now()}-${Math.random()}.json`); fs.writeFileSync(f, JSON.stringify(payload)); return run('github-actions', dir, ['ci', ['daily', 'policy'].includes(event) ? event : 'sync'], { env: { GITHUB_EVENT_PATH: f, GITHUB_EVENT_NAME: event, ...env } }); },
    cleanup: () => fs.rmSync(TMP, { recursive: true, force: true }),
  };
}
