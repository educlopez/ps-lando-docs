import { RootProvider } from 'fumadocs-ui/provider/next';
import { htmlFontClassName } from '@/lib/fonts';
import { NotFoundPage } from '@/components/not-found-page';
import { siteUrl } from '@/lib/shared';
import './global.css';

export const metadata = {
  metadataBase: new URL(siteUrl),
  title: 'Page not found',
  description: 'This URL is not part of the site.',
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
          <NotFoundPage />
        </RootProvider>
      </body>
    </html>
  );
}
