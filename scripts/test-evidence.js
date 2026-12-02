// Reproduce evidence from real test executions; failures propagate to CI.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync, execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const destination = path.join(root, 'output', 'final-evidence');
fs.mkdirSync(destination, { recursive: true });
let revision = 'Source archive (Git metadata unavailable)';
try {
  revision = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
} catch {
  const snapshot = path.join(root, 'SOURCE_REVISION.txt');
  if (fs.existsSync(snapshot)) revision = fs.readFileSync(snapshot, 'utf8').trim();
}
const manifest = { generatedAt: new Date().toISOString(), node: process.version,
  platform: `${process.platform}/${process.arch}`, commit: revision, runs: [] };
const tests = fs.readdirSync(path.join(root, 'test')).filter(n => n.endsWith('.test.js')).sort().map(n => `test/${n}`);
for (const [name, executable, args] of [
  ['unit-integration', process.execPath, ['--test', '--test-reporter=tap', ...tests]],
  ['browser', process.execPath, ['node_modules/@playwright/test/cli.js', 'test']],
]) {
  console.log(`Running ${name} tests...`);
  const result = spawnSync(executable, args, { cwd: root, encoding: 'utf8', timeout: 180000, maxBuffer: 20 * 1024 * 1024 });
  fs.writeFileSync(path.join(destination, `${name}.txt`), (result.stdout || '') + (result.stderr || '') + (result.error ? `\n${result.error.message}\n` : ''));
  manifest.runs.push({ name, command: [executable, ...args], status: result.status, signal: result.signal, passed: result.status === 0 });
}
fs.writeFileSync(path.join(destination, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(`Evidence saved in ${destination}`);
if (manifest.runs.some(run => !run.passed)) process.exitCode = 1;
