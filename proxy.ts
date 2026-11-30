import { NextRequest, NextResponse, type NextFetchEvent } from 'next/server';
import { isMarkdownPreferred, rewritePath } from 'fumadocs-core/negotiation';
import { createI18nMiddleware } from 'fumadocs-core/i18n/middleware';
import { docsContentRoute, docsRoute } from '@/lib/shared';
import { i18n, isLocale } from '@/lib/i18n';
import {
  isDefaultLocalePrefix,
  isValidPagePath,
  pathWithoutDefaultLocalePrefix,
} from '@/lib/valid-routes';

const { rewrite: rewriteDocs } = rewritePath(
  `${docsRoute}{/*path}`,
  `${docsContentRoute}{/*path}/content.md`,
);
const { rewrite: rewriteSuffix } = rewritePath(
  `${docsRoute}{/*path}.mdx`,
  `${docsContentRoute}{/*path}/content.md`,
);

const i18nProxy = createI18nMiddleware(i18n);
const LOCALE_COOKIE = 'FD_LOCALE';
const RENDER_404_HEADER = 'x-ps-lando-404';

/**
 * Paths that should NOT go through the i18n middleware.
 * These are locale-agnostic API / asset routes, including Next.js
 * metadata file conventions (manifest, opengraph-image, etc.) which
 * must resolve at the root, not under /[lang]/.
 *
 * Keep this list exact (or a real directory prefix like /_next/, /api/).
 */
const I18N_BYPASS_PREFIXES = [
  '/api/',
  '/llms.txt',
  '/llms-full.txt',
  '/llms.mdx/',
  '/og/',
  '/_next/',
];

const I18N_BYPASS_EXACT = new Set([
  '/favicon.ico',
  '/icon',
  '/icon.svg',
  '/apple-icon',
  '/opengraph-image',
  '/twitter-image',
  '/manifest.webmanifest',
  '/sitemap.xml',
  '/robots.txt',
  '/clouds.webp',
]);

function isBypassedFromI18n(pathname: string): boolean {
  if (I18N_BYPASS_EXACT.has(pathname)) return true;
  return I18N_BYPASS_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(p),
  );
}

function localeFromPath(pathname: string): 'en' | 'es' {
  const first = pathname.split('/').filter(Boolean)[0];
  return isLocale(first) ? first : 'en';
}

/**
 * On a fresh visit (no FD_LOCALE cookie) where the user hasn't pinned a
 * locale via URL, parse Accept-Language and redirect to /es/... if the
 * preferred match is Spanish. Otherwise fall through to the EN default.
 *
 * Once a cookie is set (by the language switcher) we stop second-guessing
 * the user.
 */
function negotiateAcceptLanguage(request: NextRequest): NextResponse | null {
  if (request.cookies.get(LOCALE_COOKIE)) return null;

  const pathname = request.nextUrl.pathname;
  const firstSeg = pathname.split('/')[1];
  // Already on a locale-prefixed URL — leave it alone.
  if (isLocale(firstSeg)) return null;

  const header = request.headers.get('accept-language');
  if (!header) return null;

  // Cheap negotiation: pick the first language tag whose prefix is `es`.
  const tags = header.split(',').map((s) => s.split(';')[0].trim().toLowerCase());
  const prefersEs = tags.some(
    (tag) => tag === 'es' || tag.startsWith('es-'),
  );
  if (!prefersEs) return null;

  const url = new URL(request.nextUrl);
  url.pathname = `/es${pathname === '/' ? '' : pathname}`;
  const res = NextResponse.redirect(url);
  res.cookies.set(LOCALE_COOKIE, 'es');
  return res;
}

/**
 * Next 16.4.5 `notFound()` under [lang] returns the `__next_error__` shell,
 * and `NextResponse.rewrite(..., { status: 404 })` does not keep the status
 * on the default locale. Fetch the [...rest] 404 document (HTTP 200) and
 * re-emit it as 404 so crawlers see one robots meta and the right lang.
 */
async function document404FromApp(
  request: NextRequest,
  locale: 'en' | 'es',
): Promise<NextResponse> {
  const renderPath = locale === 'es' ? '/es/x' : '/x';
  const headers = new Headers();
  headers.set(RENDER_404_HEADER, '1');
  headers.set('accept', 'text/html');
  const cookie = request.headers.get('cookie');
  if (cookie) headers.set('cookie', cookie);

  let url = new URL(renderPath, request.url);
  let res = await fetch(url, { headers, redirect: 'manual' });
  if (res.status >= 300 && res.status < 400) {
    const location = res.headers.get('location');
    if (location) {
      url = new URL(location, url);
      res = await fetch(url, { headers, redirect: 'manual' });
    }
  }

  const html = await res.text();
  return new NextResponse(html, {
    status: 404,
    headers: { 'content-type': 'text/html; charset=utf-8' },
  });
}

export default async function proxy(request: NextRequest, event: NextFetchEvent) {
  // 1. Markdown content negotiation runs FIRST so .mdx URLs and
  //    Accept: text/markdown clients still hit the raw content route.
  const result = rewriteSuffix(request.nextUrl.pathname);
  if (result) {
    return NextResponse.rewrite(new URL(result, request.nextUrl));
  }

  if (isMarkdownPreferred(request)) {
    const docsResult = rewriteDocs(request.nextUrl.pathname);
    if (docsResult) {
      return NextResponse.rewrite(new URL(docsResult, request.nextUrl));
    }
  }

  // 2. Skip i18n for API / known asset routes. Unknown files (e.g. /foo.webp)
  //    fall through to the locale 404 document.
  if (isBypassedFromI18n(request.nextUrl.pathname)) {
    return NextResponse.next();
  }

  // Inner render of the 404 document — do not loop.
  if (request.headers.get(RENDER_404_HEADER) === '1') {
    return i18nProxy(request, event);
  }

  // 3. Accept-Language detection (first visit only).
  const negotiated = negotiateAcceptLanguage(request);
  if (negotiated) return negotiated;

  const pathname = request.nextUrl.pathname;

  // 4. hideLocale: 'default-locale' — `/en` and `/en/...` must reach
  //    i18nProxy so valid pages 307 to the prefix-free URL. 404 only when
  //    the destination without `/en` is not a known page.
  if (isDefaultLocalePrefix(pathname)) {
    if (isValidPagePath(pathWithoutDefaultLocalePrefix(pathname))) {
      return i18nProxy(request, event);
    }
    return document404FromApp(request, 'en');
  }

  // 5. Unknown paths (including unknown docs slugs) — styled locale 404.
  if (!isValidPagePath(pathname)) {
    return document404FromApp(request, localeFromPath(pathname));
  }

  // 6. Hand off to Fumadocs' i18n middleware. With hideLocale:
  //    'default-locale', /docs is rewritten internally to /en/docs and
  //    /es/docs serves ES.
  return i18nProxy(request, event);
}
