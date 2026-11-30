import { MarketingHeader } from '@/components/marketing-header';
import type { Locale } from '@/lib/i18n';

/**
 * Standalone marketing layout for the home page. Replaces Fumadocs'
 * HomeLayout so we can match the GitBook chrome 1:1: announcement bar +
 * minimal centered nav. Docs pages keep using Fumadocs' DocsLayout.
 */
export default async function HomeMarketingLayout({
  params,
  children,
}: LayoutProps<'/[lang]'>) {
  const { lang } = await params;
  const locale = lang as Locale;

  return (
    <>
      <MarketingHeader locale={locale} />
      <main className="flex flex-col flex-1">{children}</main>
    </>
  );
}
