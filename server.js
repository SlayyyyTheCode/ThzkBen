#!/usr/bin/env node
/*
 * Zero-dependency HTTPS static server for SQL Dojo.
 *   node server.js            -> https://localhost:8443
 *   PORT=9443 node server.js
 * Uses certs/localhost.pem + certs/localhost-key.pem. If missing, generates a
 * self-signed certificate with OpenSSL (or drop in your own, e.g. from mkcert).
 */
const https = require('https');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const PORT = Number(process.env.PORT) || 8443;
const HOST = process.env.HOST || '127.0.0.1';
const ROOT = path.join(__dirname, 'public');
const CERT_DIR = path.join(__dirname, 'certs');
const CERT = path.join(CERT_DIR, 'localhost.pem');
const KEY = path.join(CERT_DIR, 'localhost-key.pem');

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.wasm': 'application/wasm', '.mjs': 'text/javascript; charset=utf-8', '.zip': 'application/zip', '.svg': 'image/svg+xml', '.png': 'image/png',
  '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8',
};

function ensureCert() {
  if (fs.existsSync(CERT) && fs.existsSync(KEY)) return;
  fs.mkdirSync(CERT_DIR, { recursive: true });
  console.log('No certificate found - generating a self-signed one for localhost (valid 825 days)...');
  try {
    execFileSync('openssl', [
      'req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-sha256', '-days', '825',
      '-keyout', KEY, '-out', CERT, '-subj', '/CN=localhost',
      '-addext', 'subjectAltName=DNS:localhost,IP:127.0.0.1,IP:::1',
      '-addext', 'keyUsage=digitalSignature,keyEncipherment',
      '-addext', 'extendedKeyUsage=serverAuth',
    ], { stdio: ['ignore', 'ignore', 'pipe'] });
  } catch (e) {
    console.error('\nCould not run OpenSSL to create a certificate.');
    console.error('Install OpenSSL (Git for Windows ships it), or create a trusted cert with mkcert:');
    console.error('  mkcert -install && mkcert -cert-file certs/localhost.pem -key-file certs/localhost-key.pem localhost 127.0.0.1 ::1\n');
    process.exit(1);
  }
}

ensureCert();

const server = https.createServer({ cert: fs.readFileSync(CERT), key: fs.readFileSync(KEY) }, (req, res) => {
  let urlPath;
  try { urlPath = decodeURIComponent(new URL(req.url, 'https://localhost').pathname); }
  catch { res.writeHead(400); return res.end('Bad request'); }
  if (urlPath.endsWith('/')) urlPath += 'index.html';
  const file = path.normalize(path.join(ROOT, urlPath));
  if (!file.startsWith(ROOT + path.sep)) { res.writeHead(403); return res.end('Forbidden'); }

  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Content-Length': st.size,
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
      'Strict-Transport-Security': 'max-age=31536000',
      'Content-Security-Policy': "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; worker-src 'self'; connect-src 'self'",
    });
    fs.createReadStream(file).pipe(res);
  });
});

server.on('error', (e) => {
  if (e.code === 'EADDRINUSE') console.error(`Port ${PORT} is in use. Try: PORT=9443 node server.js`);
  else console.error(e);
  process.exit(1);
});

server.listen(PORT, HOST, () => {
  const url = `https://${HOST === '127.0.0.1' ? 'localhost' : HOST}:${PORT}`;
  console.log(`\n  SQL Dojo running at ${url}\n`);
  console.log('  Self-signed cert? Your browser will warn once: choose "Advanced" -> "Proceed to localhost".');
  console.log('  Press Ctrl+C to stop.\n');
});
