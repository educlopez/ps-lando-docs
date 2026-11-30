import type { Metadata } from 'next';
import { NotFoundPage } from '@/components/not-found-page';
import { getDict } from '@/lib/i18n/dict';
import { getNotFoundLocale } from '@/lib/not-found-locale';

/**
 * Locale 404. Wrapped by `app/[lang]/layout.tsx`, which already sets
 * <html lang> from the route param — do not emit another document shell.
 */
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getNotFoundLocale();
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

export default async function LocaleNotFound() {
  const locale = await getNotFoundLocale();
  return <NotFoundPage locale={locale} />;
}
