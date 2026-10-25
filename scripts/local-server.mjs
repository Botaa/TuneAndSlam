import { createServer, request as httpsRequest } from 'node:https';
import { request as httpRequest } from 'node:http';
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { spawn } from 'node:child_process';
const settings = JSON.parse(readFileSync('.local/settings.json', 'utf8').replace(/^\uFEFF/, ''));
const ca = readFileSync('.local/localhost.pem');
let next;
const stopToken = randomBytes(32).toString('hex');
function destination(url) { return url === '/api' || url.startsWith('/api/') || url.startsWith('/api?'); }
function allowedHost(host) {
  const hostname = String(host ?? '').toLowerCase().split(':')[0];
  return host === 'localhost:8443' || hostname.endsWith('.trycloudflare.com');
}
const tls = { pfx: readFileSync('.local/localhost.pfx'), passphrase: settings.CertificatePassword };
const server = createServer(tls, (req, res) => {
  if (!allowedHost(req.headers.host)) { res.writeHead(421).end('Use https://localhost:8443 or the active Cloudflare tunnel'); return; }
  if (req.url === '/__local/stop') {
    const supplied = Buffer.from(String(req.headers['x-local-stop'] ?? ''));
    const expected = Buffer.from(stopToken);
    if (req.method !== 'POST' || supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) { res.writeHead(403).end(); return; }
    res.writeHead(204).end(); setTimeout(stop, 100); return;
  }
  const api = destination(req.url ?? '/');
  const headers = { ...req.headers, host: api ? req.headers.host : 'localhost:3000' };
  for (const name of Object.keys(headers)) if (name.startsWith('x-forwarded-') || name === 'forwarded') delete headers[name];
  const upstream = (api ? httpsRequest : httpRequest)({ hostname: '127.0.0.1', port: api ? 7043 : 3000, path: req.url, method: req.method, headers,
    ...(api ? { ca, servername: 'localhost' } : {}) }, incoming => { res.writeHead(incoming.statusCode ?? 502, incoming.headers); incoming.pipe(res); });
  upstream.on('error', () => { if (!res.headersSent) res.writeHead(502, { 'Content-Type': 'text/plain' }); res.end('Local service is starting or unavailable. Retry shortly.'); });
  req.on('aborted', () => upstream.destroy());
  req.pipe(upstream);
});
server.on('upgrade', (req, socket, head) => {
  if (!allowedHost(req.headers.host) || destination(req.url ?? '/')) { socket.destroy(); return; }
  const upstream = httpRequest({ hostname: '127.0.0.1', port: 3000, path: req.url, headers: { ...req.headers, host: 'localhost:3000' } });
  upstream.on('upgrade', (response, remote, remoteHead) => {
    socket.write(`HTTP/1.1 ${response.statusCode} ${response.statusMessage}\r\n` + Object.entries(response.headers).map(([key, value]) => `${key}: ${value}\r\n`).join('') + '\r\n');
    if (remoteHead.length) socket.write(remoteHead);
    if (head.length) remote.write(head);
    remote.on('error', () => socket.destroy()); socket.on('error', () => remote.destroy());
    socket.pipe(remote).pipe(socket);
  });
  upstream.on('error', () => socket.destroy()); upstream.end();
});
let closing = false;
// Browsers may resolve localhost to either loopback family and cache that choice.
const ipv6Server = createServer(tls, server.listeners('request')[0]);
ipv6Server.on('upgrade', server.listeners('upgrade')[0]);
ipv6Server.on('error', error => { console.error(`IPv6 localhost: ${error.message}`); stop(); });
function stop() {
  if (closing) return;
  closing = true;
  if (next && next.exitCode === null && next.pid) {
    if (process.platform === 'win32') spawn('taskkill', ['/PID', String(next.pid), '/T', '/F'], { windowsHide: true, stdio: 'ignore' });
    else next.kill();
  }
  server.close();
  ipv6Server.close();
  try { if (JSON.parse(readFileSync('.local/runtime.json', 'utf8')).token === stopToken) rmSync('.local/runtime.json'); } catch {}
  setTimeout(() => process.exit(), 1000).unref();
}
process.on('SIGINT', stop); process.on('SIGTERM', stop);
server.on('error', error => { console.error(error.message); stop(); process.exitCode = 1; });
server.listen(8443, '127.0.0.1', () => {
  ipv6Server.listen(8443, '::1');
  writeFileSync('.local/runtime.json', JSON.stringify({token:stopToken}));
  next = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'dev', '--hostname', '127.0.0.1', '--port', '3000'], { stdio: 'inherit', windowsHide: true });
  next.on('exit', stop);
  next.on('error', error => { console.error(error.message); stop(); });
  console.log('TuneAndSlam: https://localhost:8443 — Ctrl+C to stop.');
});
