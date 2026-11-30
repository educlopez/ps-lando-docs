import { VALID_PAGE_PATHS } from '@/lib/valid-routes.generated';

const validPagePaths = new Set(VALID_PAGE_PATHS);

function normalizePath(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith('/')) {
    return pathname.slice(0, -1);
  }
  return pathname || '/';
}

/**
 * Exact public page URLs (home + Fumadocs slugs). Generated at prebuild so
 * the proxy does not import the Fumadocs source/MDX graph.
 *
 * Default-locale prefixes (`/en`, `/en/docs`, ...) are not in this set;
 * hideLocale strips them in i18nProxy with a 307.
 */
export function isValidPagePath(pathname: string): boolean {
  return validPagePaths.has(normalizePath(pathname));
}

/** Public path after stripping a leading `/en` (hideLocale default locale). */
export function pathWithoutDefaultLocalePrefix(pathname: string): string {
  const n = normalizePath(pathname);
  if (n === '/en') return '/';
  if (n.startsWith('/en/')) return normalizePath(n.slice(3));
  return n;
}

export function isDefaultLocalePrefix(pathname: string): boolean {
  const n = normalizePath(pathname);
  return n === '/en' || n.startsWith('/en/');
}
