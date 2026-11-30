import type { Metadata } from 'next';
import { RootProvider } from 'fumadocs-ui/provider/next';
import { htmlFontClassName } from '@/lib/fonts';
import { NotFoundPage } from '@/components/not-found-page';
import { getDict } from '@/lib/i18n/dict';
import { siteUrl } from '@/lib/shared';
import './global.css';

const copy = getDict('en').notFound;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: copy.title,
  description: copy.body,
  robots: {
    index: false,
    follow: false,
    googleBot: { index: false, follow: false },
  },
};

/**
 * Full document for URLs that match no route at all. Next.js skips layouts
 * here, so <html>/<body> must live in this file (experimental.globalNotFound).
 */
export default function GlobalNotFound() {
  return (
    <html lang="en" className={htmlFontClassName} suppressHydrationWarning>
      <body className="flex flex-col min-h-screen font-sans antialiased">
        <RootProvider>
          <NotFoundPage locale="en" />
        </RootProvider>
      </body>
    </html>
  );
}
