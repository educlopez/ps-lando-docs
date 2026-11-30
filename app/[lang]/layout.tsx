import { notFound } from 'next/navigation';
import type { Metadata, Viewport } from 'next';
import { RootProvider } from 'fumadocs-ui/provider/next';
import { Analytics } from '@vercel/analytics/next';
import { isLocale, type Locale } from '@/lib/i18n';
import {
  appName,
  author,
  description,
  docsRepoUrl,
  keywords,
  siteUrl,
  tagline,
  twitterHandle,
} from '@/lib/shared';
import { htmlFontClassName } from '@/lib/fonts';
import '../global.css';

/**
 * Per-locale copy used to override the root <title>/<description> so that
 * Spanish URLs ship Spanish metadata. Marketing tagline and meta description
 * stay in sync with `lib/i18n/dict.ts` hero/finalCta copy.
 */
const localeMeta: Record<Locale, { title: string; description: string; ogLocale: string }> = {
  en: {
    title: `${appName} — ${tagline}`,
    description,
    ogLocale: 'en_US',
  },
  es: {
    title: `${appName} — Sandboxes locales de PrestaShop en 6 minutos`,
    description:
      'Levanta sandboxes locales de PrestaShop 8 y 9 en 6 minutos con ps-lando, un CLI basado en Lando: hooks, recipes, reset/dump/restore de DB, tema y módulos.',
    ogLocale: 'es_ES',
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#15a8a3' },
    { media: '(prefers-color-scheme: dark)', color: '#0a0f10' },
  ],
  colorScheme: 'dark light',
  width: 'device-width',
  initialScale: 1,
};

export async function generateMetadata(
  props: LayoutProps<'/[lang]'>,
): Promise<Metadata> {
  const { lang } = await props.params;
  if (!isLocale(lang)) return {};

  const meta = localeMeta[lang];
  const path = lang === 'en' ? '/' : `/${lang}`;

  return {
    metadataBase: new URL(siteUrl),
    applicationName: appName,
    keywords: [...keywords],
    authors: [{ name: author, url: 'https://github.com/educlopez' }],
    creator: author,
    publisher: author,
    category: 'technology',
    referrer: 'origin-when-cross-origin',
    formatDetection: { telephone: false, email: false, address: false },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-image-preview': 'large',
        'max-snippet': -1,
        'max-video-preview': -1,
      },
    },
    other: {
      'github:repo': docsRepoUrl,
    },
    // `absolute` skips the `%s · ps-lando` template: the home title
    // already starts with the brand, so templating it would repeat it.
    title: { absolute: meta.title, template: `%s · ${appName}` },
    description: meta.description,
    alternates: {
      canonical: path,
      languages: {
        en: '/',
        es: '/es',
        'x-default': '/',
      },
    },
    openGraph: {
      title: meta.title,
      description: meta.description,
      url: path,
      locale: meta.ogLocale,
      alternateLocale: lang === 'en' ? ['es_ES'] : ['en_US'],
      images: [{ url: '/opengraph-image', width: 1200, height: 630, alt: meta.title }],
    },
    twitter: {
      card: 'summary_large_image',
      title: meta.title,
      description: meta.description,
      creator: twitterHandle,
      site: twitterHandle,
      images: ['/twitter-image'],
    },
  };
}

/**
 * Root layout lives under [lang] (Next.js i18n). `<html lang>` follows the
 * route param so crawlers match hreflang, and 404s inside this tree keep a
 * complete document shell.
 */
export default async function LocaleLayout({
  params,
  children,
}: LayoutProps<'/[lang]'>) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();

  return (
    <html
      lang={lang}
      className={htmlFontClassName}
      suppressHydrationWarning
    >
      <body className="flex flex-col min-h-screen font-sans antialiased">
        <RootProvider>{children}</RootProvider>
        <Analytics />
      </body>
    </html>
  );
}

export function generateStaticParams() {
  return [{ lang: 'en' }, { lang: 'es' }];
}
