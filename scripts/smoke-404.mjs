#!/usr/bin/env node
/**
 * Post-build 404 smoke: HTTP 404, <html lang> per locale, a single robots
 * meta, site chrome/styles, and localised copy. Also checks that real
 * favicon.ico is 200.
 *
 * Usage:
 *   BASE_URL=http://127.0.0.1:3000 node scripts/smoke-404.mjs
 *   pnpm test:smoke-404   # starts `next start` on an ephemeral port
 */
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { setTimeout as sleep } from 'node:timers/promises';

const EN_TITLE = 'Page not found';
const ES_TITLE = 'Página no encontrada';

/** @typedef {{ path: string, lang: string, title: string, status?: number }} Case */

/** @type {Case[]} */
const CASES = [
  { path: '/x', lang: 'en', title: EN_TITLE },
  { path: '/es/x', lang: 'es', title: ES_TITLE },
  { path: '/docs/no-existe', lang: 'en', title: EN_TITLE },
  { path: '/es/docs/no-existe', lang: 'es', title: ES_TITLE },
  { path: '/es/docs/guides/no-such-guide', lang: 'es', title: ES_TITLE },
  { path: '/no-such.txt', lang: 'en', title: EN_TITLE },
  { path: '/foo.webp', lang: 'en', title: EN_TITLE },
];

/** hideLocale: default-locale — prefix-free EN URLs, 307 from /en/... */
const REDIRECTS = [
  { path: '/en', location: '/' },
  { path: '/en/docs', location: '/docs' },
  { path: '/en/docs/changelog', location: '/docs/changelog' },
];

function countRobotsMeta(html) {
  const matches = html.matchAll(
    /<meta\b[^>]*\bname=["']robots["'][^>]*>/gi,
  );
  return [...matches].length;
}

function htmlLang(html) {
  const m = html.match(/<html\b[^>]*\blang=["']([^"']+)["']/i);
  return m ? m[1] : null;
}

function hasErrorShell(html) {
  return /id=["']__next_error__["']/.test(html);
}

function hasStyles(html) {
  return (
    /<link\b[^>]*rel=["']stylesheet["']/i.test(html) ||
    /<style[\s>]/i.test(html) ||
    /\/_next\/static\/[^"']+\.css/.test(html)
  );
}

function fail(msg) {
  console.error(`FAIL  ${msg}`);
}

function ok(msg) {
  console.log(`ok    ${msg}`);
}

async function checkCase(base, c) {
  const url = new URL(c.path, base).href;
  const expectedStatus = c.status ?? 404;
  const res = await fetch(url, { redirect: 'manual' });
  const html = await res.text();
  const errors = [];

  if (res.status !== expectedStatus) {
    errors.push(`status ${res.status} (want ${expectedStatus})`);
  }
  if (hasErrorShell(html)) {
    errors.push('__next_error__ shell');
  }
  const lang = htmlLang(html);
  if (lang !== c.lang) {
    errors.push(`html lang=${JSON.stringify(lang)} (want ${c.lang})`);
  }
  const robots = countRobotsMeta(html);
  if (robots !== 1) {
    errors.push(`${robots} robots meta (want 1)`);
  }
  if (expectedStatus === 404 && !html.includes(c.title)) {
    errors.push(`missing title ${JSON.stringify(c.title)}`);
  }
  if (expectedStatus === 404 && !hasStyles(html)) {
    errors.push('no stylesheet');
  }

  if (errors.length) {
    fail(`${c.path} — ${errors.join('; ')}`);
    return false;
  }
  ok(`${c.path}  ${res.status}  lang=${lang}  robots=${robots}`);
  return true;
}

async function checkRedirect(base, c) {
  const url = new URL(c.path, base).href;
  const res = await fetch(url, { redirect: 'manual' });
  const loc = res.headers.get('location');
  const locPath = loc ? new URL(loc, base).pathname.replace(/\/$/, '') || '/' : null;
  const want = c.location.replace(/\/$/, '') || '/';
  if (res.status !== 307 && res.status !== 308) {
    fail(`${c.path} — status ${res.status} (want 307)`);
    return false;
  }
  if (locPath !== want) {
    fail(`${c.path} — Location ${JSON.stringify(loc)} (want ${c.location})`);
    return false;
  }
  ok(`${c.path}  ${res.status}  Location=${locPath}`);
  return true;
}

async function checkFavicon(base) {
  const url = new URL('/favicon.ico', base).href;
  const res = await fetch(url, { redirect: 'manual' });
  const type = res.headers.get('content-type') ?? '';
  if (res.status !== 200) {
    fail(`/favicon.ico — status ${res.status} (want 200)`);
    return false;
  }
  if (!/image|icon|octet-stream/i.test(type)) {
    fail(`/favicon.ico — content-type ${type}`);
    return false;
  }
  ok(`/favicon.ico  200  ${type}`);
  return true;
}

async function freePort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      if (!addr || typeof addr === 'string') {
        server.close();
        reject(new Error('could not bind'));
        return;
      }
      const { port } = addr;
      server.close(() => resolve(port));
    });
    server.on('error', reject);
  });
}

async function waitForServer(base, child) {
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`next start exited ${child.exitCode}`);
    }
    try {
      const res = await fetch(base, { redirect: 'manual' });
      if (res.status > 0) return;
    } catch {
      // still booting
    }
    await sleep(300);
  }
  throw new Error('timed out waiting for next start');
}

async function withServer(run) {
  if (process.env.BASE_URL) {
    await run(process.env.BASE_URL.replace(/\/$/, ''));
    return;
  }

  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  const child = spawn('pnpm', ['exec', 'next', 'start', '-p', String(port)], {
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, PORT: String(port) },
  });
  let stderr = '';
  child.stderr.on('data', (buf) => {
    stderr += buf.toString();
  });
  try {
    await waitForServer(base, child);
    await run(base);
  } catch (err) {
    if (stderr) console.error(stderr);
    throw err;
  } finally {
    child.kill('SIGTERM');
    await sleep(500);
    if (child.exitCode === null) child.kill('SIGKILL');
  }
}

async function main() {
  let failed = 0;
  await withServer(async (base) => {
    for (const c of REDIRECTS) {
      if (!(await checkRedirect(base, c))) failed += 1;
    }
    for (const c of CASES) {
      if (!(await checkCase(base, c))) failed += 1;
    }
    if (!(await checkFavicon(base))) failed += 1;
  });
  if (failed) {
    console.error(`\n${failed} check(s) failed`);
    process.exit(1);
  }
  console.log('\nall 404 smoke checks passed');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
