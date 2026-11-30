import { source } from '@/lib/source';
import { i18n } from '@/lib/i18n';

function normalizePath(pathname: string): string {
  if (pathname.length > 1 && pathname.endsWith('/')) {
    return pathname.slice(0, -1);
  }
  return pathname || '/';
}

/**
 * Exact public page URLs: home per locale plus every Fumadocs slug.
 * Used by the proxy so unknown /docs/* paths are not treated as real pages.
 */
function collectValidPagePaths(): Set<string> {
  const paths = new Set<string>(['/', '/es']);
  for (const locale of i18n.languages) {
    for (const page of source.getPages(locale)) {
      paths.add(normalizePath(page.url));
    }
  }
  return paths;
}

export const validPagePaths = collectValidPagePaths();

export function isValidPagePath(pathname: string): boolean {
  return validPagePaths.has(normalizePath(pathname));
}
