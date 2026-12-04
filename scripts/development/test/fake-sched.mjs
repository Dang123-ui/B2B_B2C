// Test double for OS schedulers (schtasks/powershell, launchctl, systemctl). Never touches the real system.
// State: JSON at $FAKE_SCHED_STATE → { tasks: { name: { enabled, def } }, calls: [] }
import fs from 'node:fs';
import path from 'node:path';

const S = process.env.FAKE_SCHED_STATE, [cmd, ...a] = process.argv.slice(2);
const st = fs.existsSync(S) ? JSON.parse(fs.readFileSync(S, 'utf8')) : { tasks: {}, calls: [] };
st.calls.push([cmd, ...a].join(' '));
const done = (code = 0, out = '') => { fs.writeFileSync(S, JSON.stringify(st, null, 1)); if (out) process.stdout.write(out); process.exit(code); };
const flag = n => a[a.indexOf(n) + 1];

if (cmd === 'schtasks') {
  const name = flag('/TN');
  if (a[0] === '/Create') { st.tasks[name] = { enabled: true, def: fs.readFileSync(flag('/XML'), 'utf16le').replace(/^﻿/, '') }; done(0, 'SUCCESS'); }
  if (!st.tasks[name]) done(1, `ERROR: The system cannot find the file specified. (${name})`);
  if (a[0] === '/Change') { st.tasks[name].enabled = a.includes('/ENABLE'); done(0, 'SUCCESS'); }
  if (a[0] === '/Delete') { delete st.tasks[name]; done(0, 'SUCCESS'); }
}
if (cmd === 'powershell') {
  const name = (a.join(' ').match(/-TaskName '([^']+)'/) || [])[1], t = st.tasks[name];
  if (!t) done(3);
  done(0, JSON.stringify({ state: t.enabled ? 'Ready' : 'Disabled', next: '2026-12-04 17:00', last: '', result: 267011 }));
}
if (cmd === 'launchctl') {
  if (a[0] === 'bootstrap') { const label = path.basename(a[2], '.plist'); st.tasks[label] = { enabled: true, def: fs.readFileSync(a[2], 'utf8') }; done(); }
  const label = String(a[1] || '').split('/').pop();
  if (a[0] === 'bootout') { if (st.tasks[label]) st.tasks[label].enabled = false; done(st.tasks[label] ? 0 : 3); }
  if (a[0] === 'print') done(st.tasks[label]?.enabled ? 0 : 113);
}
if (cmd === 'systemctl') {
  const unit = a[a.length - 1].replace(/\.timer$/, '');
  if (a.includes('daemon-reload')) done();
  if (a.includes('enable')) { st.tasks[unit] = { ...(st.tasks[unit] || {}), enabled: true }; done(); }
  if (a.includes('disable')) { if (st.tasks[unit]) st.tasks[unit].enabled = false; done(); }
  if (a.includes('is-enabled')) done(0, st.tasks[unit]?.enabled ? 'enabled' : 'disabled');
}
done(2, `fake-sched: unsupported ${cmd} ${a.join(' ')}`);
