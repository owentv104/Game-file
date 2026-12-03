import dns from 'node:dns/promises';
import net from 'node:net';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import express from 'express';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const MAX_REDIRECTS = 5;
const MAX_BODY_BYTES = 10 * 1024 * 1024;
const REQUEST_TIMEOUT_MS = 12000;

function isPrivateOrReservedIpv4(ip) {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b, c] = parts;
  if (a === 0) return true;
  if (a === 10) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 0 && c === 0) return true;
  if (a === 192 && b === 0 && c === 2) return true;
  if (a === 192 && b === 168) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  if (a === 198 && b === 51 && c === 100) return true;
  if (a === 203 && b === 0 && c === 113) return true;
  if (a >= 224) return true;
  return false;
}

function isPrivateOrReservedIp(ip) {
  const normalized = ip.toLowerCase().trim();
  if (net.isIPv4(normalized)) {
    return isPrivateOrReservedIpv4(normalized);
  }
  if (net.isIPv6(normalized)) {
    if (normalized === '::' || normalized === '::1') return true;
    if (normalized.startsWith('::ffff:')) {
      const mappedV4 = normalized.slice(7);
      if (net.isIPv4(mappedV4)) return isPrivateOrReservedIpv4(mappedV4);
    }
    const firstHextet = parseInt(normalized.split(':')[0] || '0', 16);
    if ((firstHextet & 0xfe00) === 0xfc00) return true;
    if ((firstHextet & 0xffc0) === 0xfe80) return true;
    if ((firstHextet & 0xff00) === 0xff00) return true;
    return false;
  }
  return true;
}

async function assertSafePublicUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('Invalid URL format.');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Only HTTP and HTTPS URLs are permitted.');
  }
  if (parsed.username || parsed.password) {
    throw new Error('URLs with embedded credentials are not permitted.');
  }

  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    throw new Error('Local and internal hostnames are blocked.');
  }

  if (net.isIP(host)) {
    if (isPrivateOrReservedIp(host)) {
      throw new Error('Private or loopback IP addresses are blocked.');
    }
    return parsed;
  }

  const records = await dns.lookup(host, {all: true});
  if (!records.length) {
    throw new Error('Unable to resolve target host.');
  }
  for (const record of records) {
    if (isPrivateOrReservedIp(record.address)) {
      throw new Error('Target host resolves to a restricted network address.');
    }
  }
  return parsed;
}

function toProxyUrl(target, baseUrl) {
  const trimmed = target.trim();
  if (
    !trimmed ||
    trimmed.startsWith('#') ||
    /^(javascript|data|blob|mailto|tel|about):/i.test(trimmed)
  ) {
    return target;
  }
  try {
    const resolved = new URL(trimmed, baseUrl);
    if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') {
      return target;
    }
    return `/api/proxy?url=${encodeURIComponent(resolved.href)}`;
  } catch {
    return target;
  }
}

function rewriteCss(css, baseUrl) {
  return css.replace(/url\(\s*(['"]?)([^)'"]+)\1\s*\)/gi, (_match, quote, rawPath) => {
    const cleaned = String(rawPath).trim();
    if (!cleaned || /^(data|blob):/i.test(cleaned)) {
      return `url(${quote}${cleaned}${quote})`;
    }
    return `url(${quote}${toProxyUrl(cleaned, baseUrl)}${quote})`;
  });
}

function escapeHtml(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function rewriteHtml(html, finalUrl) {
  let out = html;

  out = out.replace(/<meta[^>]+http-equiv\s*=\s*(['"]?)(Content-Security-Policy|X-Frame-Options)\1[^>]*>/gi, '');
  out = out.replace(/\s+(?:integrity|crossorigin)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  out = out.replace(/target\s*=\s*(['"])_(?:top|parent)\1/gi, 'target=$1_self$1');

  out = out.replace(
    /\b(href|src|action|poster)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi,
    (_match, attr, dqVal, sqVal) => {
      const val = dqVal !== undefined ? dqVal : sqVal;
      const rewritten = toProxyUrl(val, finalUrl);
      return `${attr}="${escapeHtml(rewritten)}"`;
    },
  );

  out = out.replace(/\bsrcset\s*=\s*(?:"([^"]*)"|'([^']*)')/gi, (_match, dqVal, sqVal) => {
    const val = dqVal !== undefined ? dqVal : sqVal;
    const rewrittenList = val
      .split(',')
      .map((entry) => {
        const parts = entry.trim().split(/\s+/);
        if (!parts[0]) return entry;
        parts[0] = toProxyUrl(parts[0], finalUrl);
        return parts.join(' ');
      })
      .join(', ');
    return `srcset="${escapeHtml(rewrittenList)}"`;
  });

  const safeSerializedUrl = JSON.stringify(finalUrl).replace(/</g, '\\u003c');
  const helperScript = `<script>
(function(){
  try {
    var currentUrl = ${safeSerializedUrl};
    function notify() {
      window.parent.postMessage({ type: 'arcade-proxy-nav', url: currentUrl, title: document.title || currentUrl }, '*');
    }
    notify();
    window.addEventListener('DOMContentLoaded', notify);
    window.addEventListener('load', notify);
    document.addEventListener('submit', function(e) {
      var form = e.target;
      if (!form || !form.tagName || form.tagName !== 'FORM') return;
      var method = (form.getAttribute('method') || 'GET').toUpperCase();
      var action = form.getAttribute('action') || '';
      if (method === 'GET' && action.indexOf('/api/proxy?url=') === 0) {
        e.preventDefault();
        var baseTarget = decodeURIComponent(action.slice('/api/proxy?url='.length));
        try {
          var targetObj = new URL(baseTarget);
          var fd = new FormData(form);
          fd.forEach(function(v, k) { targetObj.searchParams.set(k, String(v)); });
          window.location.href = '/api/proxy?url=' + encodeURIComponent(targetObj.href);
        } catch (err) {}
      }
    }, true);
  } catch (e) {}
})();
</script>`;

  if (/<\/body>/i.test(out)) {
    out = out.replace(/<\/body>/i, `${helperScript}</body>`);
  } else {
    out += helperScript;
  }

  return out;
}

async function fetchWithSafeRedirects(initialUrl) {
  let currentUrl = initialUrl;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const res = await fetch(currentUrl.href, {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location) {
        return {response: res, finalUrl: currentUrl.href};
      }
      const nextRaw = new URL(location, currentUrl.href).href;
      currentUrl = await assertSafePublicUrl(nextRaw);
      continue;
    }

    return {response: res, finalUrl: currentUrl.href};
  }

  throw new Error('Too many redirects.');
}

async function readLimitedBody(res) {
  const contentLength = Number(res.headers.get('content-length') || '0');
  if (contentLength > MAX_BODY_BYTES) {
    throw new Error('Remote response exceeds the 10 MB size limit.');
  }

  const reader = res.body?.getReader();
  if (!reader) {
    return Buffer.alloc(0);
  }

  const chunks = [];
  let total = 0;
  while (true) {
    const {done, value} = await reader.read();
    if (done) break;
    if (value) {
      total += value.byteLength;
      if (total > MAX_BODY_BYTES) {
        await reader.cancel();
        throw new Error('Remote response exceeds the 10 MB size limit.');
      }
      chunks.push(value);
    }
  }
  return Buffer.concat(chunks.map((c) => Buffer.from(c)));
}

function renderProxyErrorPage(message, targetUrl) {
  const safeMsg = escapeHtml(message);
  const safeUrl = targetUrl ? escapeHtml(targetUrl) : '';
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Unable to Load Page</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #0B111E; color: #F1F5F9; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 24px; }
    .box { max-width: 500px; width: 100%; background: #141C2F; border: 1px solid #243047; border-radius: 12px; padding: 24px; }
    h2 { margin: 0 0 8px; font-size: 18px; color: #F59E0B; }
    p { margin: 0 0 12px; color: #CBD5E1; font-size: 14px; line-height: 1.5; }
    code { display: block; background: #0B111E; border: 1px solid #243047; padding: 8px 10px; border-radius: 6px; font-size: 12px; color: #94A3B8; word-break: break-all; }
  </style>
</head>
<body>
  <div class="box">
    <h2>Page Could Not Load in Browser</h2>
    <p>${safeMsg}</p>
    ${safeUrl ? `<code>${safeUrl}</code>` : ''}
  </div>
</body>
</html>`;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');

  app.get('/api/health', (_req, res) => {
    res.json({ok: true});
  });

  app.get('/api/proxy', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    if (!rawUrl) {
      res.status(400).type('html').send(renderProxyErrorPage('Missing URL parameter.'));
      return;
    }

    try {
      const safeUrl = await assertSafePublicUrl(rawUrl);
      const {response: upstream, finalUrl} = await fetchWithSafeRedirects(safeUrl);
      const buffer = await readLimitedBody(upstream);
      const contentType = (upstream.headers.get('content-type') || 'application/octet-stream').toLowerCase();

      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'no-store');

      if (contentType.includes('text/html') || contentType.includes('application/xhtml+xml')) {
        const html = buffer.toString('utf-8');
        const rewritten = rewriteHtml(html, finalUrl);
        res.status(upstream.status).type('text/html; charset=utf-8').send(rewritten);
        return;
      }

      if (contentType.includes('text/css')) {
        const css = buffer.toString('utf-8');
        res.status(upstream.status).type('text/css; charset=utf-8').send(rewriteCss(css, finalUrl));
        return;
      }

      res.status(upstream.status).setHeader('Content-Type', contentType).send(buffer);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch target page.';
      res.status(502).type('html').send(renderProxyErrorPage(message, rawUrl));
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const {createServer} = await import('vite');
    const vite = await createServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Arcade Deck server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
