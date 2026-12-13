// Shared helpers for serverless functions
const { createClient } = require('@supabase/supabase-js');
const jwt = require('jsonwebtoken');

function supa() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Supabase env vars not configured');
  return createClient(url, key, { auth: { persistSession: false } });
}

function jwtSecret() {
  const s = process.env.APP_JWT_SECRET;
  if (!s) throw new Error('APP_JWT_SECRET not configured');
  return s;
}

function signToken(payload) {
  return jwt.sign(payload, jwtSecret(), { expiresIn: '30d' });
}

// Returns the decoded token payload, or null if missing/invalid
function verifyReq(req) {
  const h = req.headers['authorization'] || req.headers['Authorization'] || '';
  const m = /^Bearer\s+(.+)$/i.exec(h);
  if (!m) return null;
  try { return jwt.verify(m[1], jwtSecret()); } catch { return null; }
}

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  return await new Promise((resolve) => {
    let data = '';
    req.on('data', (c) => (data += c));
    req.on('end', () => { try { resolve(JSON.parse(data || '{}')); } catch { resolve({}); } });
    req.on('error', () => resolve({}));
  });
}

function send(res, status, obj) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(obj));
}

module.exports = { supa, signToken, verifyReq, readBody, send };
