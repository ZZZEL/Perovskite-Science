const { spawn } = require('node:child_process');
const { createServer } = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
async function run(name, args = [], env = process.env) {
  console.log('\nChecking ' + name);
  await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(__dirname, name + '.cjs'), ...args], { cwd: root, env, stdio: 'inherit' });
    child.once('error', reject);
    child.once('exit', code => code === 0 ? resolve() : reject(new Error(name + ' exited with ' + code)));
  });
}
(async () => {
  for (const name of ['build-viewport-tokens', 'build-landing-v2-tokens', 'build-product-v2']) await run(name, ['--check']);
  for (const name of ['check-design', 'check-experiment-core', 'check-experiment-unified-creation', 'check-experiment-agent-intents', 'check-experiment-agent-cases', 'check-experiment-clock', 'check-experiment-replay', 'check-experiment-scene-sync', 'check-experiment-model', 'check-experiment-rendering', 'check-manual-records']) await run(name);
  if (!process.argv.includes('--browser')) return;
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.woff': 'font/woff' };
  const server = createServer((req, res) => {
    let file;
    try { file = path.resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname)); }
    catch { return res.writeHead(400).end(); }
    if (file === root) file = path.join(root, 'index.html');
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) return res.writeHead(404).end();
    res.setHeader('Content-Type', types[path.extname(file)] || 'application/octet-stream');
    fs.createReadStream(file).pipe(res);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const env = { ...process.env, PVK_TEST_URL: 'http://127.0.0.1:' + server.address().port };
  try {
    await run('check-home-removal');
    await run('check-landing', [], env);
    await run('check-product-pages', [], env);
    await run('check-landing-v2', ['--v2-only'], env);
    await run('check-product-v2', [], env);
    await run('check-landing-v3', [], env);
    await run('check-platform-smoke', [], env);
  } finally { await new Promise(resolve => server.close(resolve)); }
})().catch(error => { console.error(error); process.exitCode = 1; });
