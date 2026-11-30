import Link from 'next/link';
import { MarketingHeader } from '@/components/marketing-header';
import { getDict } from '@/lib/i18n/dict';
import type { Locale } from '@/lib/i18n';

export function NotFoundPage({ locale }: { locale: Locale }) {
  const t = getDict(locale);
  const homeHref = locale === 'en' ? '/' : `/${locale}`;

  return (
    <>
      <MarketingHeader locale={locale} />
      <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-24 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">{t.notFound.title}</h1>
        <p className="text-fd-muted-foreground">{t.notFound.body}</p>
        <Link
          href={homeHref}
          className="text-fd-primary hover:underline underline-offset-2"
        >
          {t.notFound.cta}
        </Link>
      </main>
    </>
  );
}
