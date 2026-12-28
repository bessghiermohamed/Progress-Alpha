'use strict';

const express = require('express');
const path = require('path');
const { createPushRouter } = require('./push-service');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';
const WEB_DIR = path.join(__dirname, 'www');

const ALLOWED_HOST_SUFFIXES = ['.mesrs.dz', '.onou.dz'];
const ALLOWED_METHODS = new Set(['GET', 'POST', 'PUT', 'PATCH', 'DELETE']);
const ALLOWED_FORWARD_HEADERS = new Set([
  'accept',
  'content-type',
  'authorization',
  'x-timestamp',
  'x-nonce',
  'x-signature'
]);

function isTrustedTargetUrl(urlStr) {
  try {
    const parsed = new URL(String(urlStr || ''));
    if (parsed.protocol !== 'https:') return null;
    if (parsed.username || parsed.password) return null;
    if (parsed.port && parsed.port !== '443') return null;
    const host = parsed.hostname.toLowerCase();
    const ok = ALLOWED_HOST_SUFFIXES.some(
      (suffix) => host === suffix.slice(1) || host.endsWith(suffix)
    );
    return ok ? parsed : null;
  } catch (_) {
    return null;
  }
}

app.disable('x-powered-by');
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.use('/api/push', createPushRouter());

app.get('/firebase-applet-config.json', (_req, res) => {
  res.set('Cache-Control', 'no-store');
  res.sendFile(path.join(__dirname, 'firebase-applet-config.json'));
});

// Strict allowlisted proxy so browser requests to *.mesrs.dz / *.onou.dz
// work without CORS or forbidden User-Agent header restrictions.
app.post('/api/proxy', async (req, res) => {
  const { method = 'GET', url, headers = {}, body = null } = req.body || {};
  const upperMethod = String(method).toUpperCase();

  if (!ALLOWED_METHODS.has(upperMethod)) {
    return res.status(400).json({ error: 'Unsupported HTTP method' });
  }

  const targetUrl = isTrustedTargetUrl(url);
  if (!targetUrl) {
    return res.status(403).json({ error: 'Untrusted target host' });
  }

  const outHeaders = { 'User-Agent': 'okhttp/4.12.0' };
  if (headers && typeof headers === 'object') {
    for (const [key, val] of Object.entries(headers)) {
      const lower = String(key).toLowerCase();
      if (ALLOWED_FORWARD_HEADERS.has(lower) && typeof val === 'string') {
        outHeaders[lower] = val;
      }
    }
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    const fetchOpts = {
      method: upperMethod,
      headers: outHeaders,
      redirect: 'manual',
      signal: controller.signal
    };
    if (upperMethod !== 'GET' && typeof body === 'string' && body.length > 0) {
      fetchOpts.body = body;
    }

    const upstream = await fetch(targetUrl.toString(), fetchOpts);
    const rawText = await upstream.text();
    res.json({
      status: upstream.status,
      data: rawText
    });
  } catch (err) {
    const causeCode = (err && err.cause && err.cause.code) || (err && err.code) || '';
    const isTimeout =
      (err && err.name === 'AbortError') ||
      causeCode === 'UND_ERR_CONNECT_TIMEOUT' ||
      causeCode === 'ETIMEDOUT';
    res.status(isTimeout ? 504 : 502).json({
      code: isTimeout ? 'UPSTREAM_TIMEOUT' : 'UPSTREAM_UNREACHABLE',
      host: targetUrl.hostname,
      error: isTimeout
        ? `Upstream server (${targetUrl.hostname}) timed out`
        : `Upstream server (${targetUrl.hostname}) is unreachable`
    });
  } finally {
    clearTimeout(timeout);
  }
});

app.use(express.static(WEB_DIR, { extensions: ['html'] }));

app.use((req, res) => {
  if (req.method === 'GET' && !req.path.startsWith('/api/')) {
    return res.sendFile(path.join(WEB_DIR, 'index.html'));
  }
  return res.status(404).json({ error: 'Not found' });
});

app.listen(PORT, HOST, () => {
  console.log(`Progress Plus running at http://${HOST}:${PORT}`);
});
