import type { Metadata } from 'next';
import { NotFoundPage } from '@/components/not-found-page';
import { getDict } from '@/lib/i18n/dict';
import { isLocale } from '@/lib/i18n';

/**
 * Renders the locale 404 document. Next 16.4.5 `notFound()` under [lang]
 * emits the `__next_error__` shell (no lang, dual robots meta), so this
 * page is a real route. The proxy rewrites unknown URLs here with HTTP 404.
 */
export async function generateMetadata(
  props: PageProps<'/[lang]/[...rest]'>,
): Promise<Metadata> {
  const { lang } = await props.params;
  const locale = isLocale(lang) ? lang : 'en';
  const t = getDict(locale);
  return {
    title: t.notFound.title,
    description: t.notFound.body,
    robots: {
      index: false,
      follow: false,
      googleBot: { index: false, follow: false },
    },
  };
}

export default async function UnmatchedLocalePath(
  props: PageProps<'/[lang]/[...rest]'>,
) {
  const { lang } = await props.params;
  const locale = isLocale(lang) ? lang : 'en';
  return <NotFoundPage locale={locale} />;
}
