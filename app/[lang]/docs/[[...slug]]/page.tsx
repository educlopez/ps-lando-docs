import { getPageImage, getPageMarkdownUrl, source } from '@/lib/source';
import {
  DocsBody,
  DocsDescription,
  DocsPage,
  DocsTitle,
  MarkdownCopyButton,
  ViewOptionsPopover,
} from 'fumadocs-ui/layouts/docs/page';
import { notFound } from 'next/navigation';
import { getMDXComponents } from '@/components/mdx';
import type { Metadata } from 'next';
import { createRelativeLink } from 'fumadocs-ui/mdx';
import { docsRepoUrl, gitConfig } from '@/lib/shared';

export default async function Page(props: PageProps<'/[lang]/docs/[[...slug]]'>) {
  const params = await props.params;
  const page = source.getPage(params.slug, params.lang);
  if (!page) notFound();

  const MDX = page.data.body;
  const markdownUrl = getPageMarkdownUrl(page).url;

  return (
    <DocsPage toc={page.data.toc} full={page.data.full}>
      <DocsTitle>{page.data.title}</DocsTitle>
      <DocsDescription className="mb-0">{page.data.description}</DocsDescription>
      <div className="flex flex-row gap-2 items-center border-b pb-6">
        <MarkdownCopyButton markdownUrl={markdownUrl} />
        <ViewOptionsPopover
          markdownUrl={markdownUrl}
          githubUrl={`${docsRepoUrl}/blob/${gitConfig.branch}/content/docs/${page.path}`}
        />
      </div>
      <DocsBody>
        <MDX
          components={getMDXComponents({
            // this allows you to link to other pages with relative file paths
            a: createRelativeLink(source, page),
          })}
        />
      </DocsBody>
    </DocsPage>
  );
}

export async function generateStaticParams() {
  return source.generateParams('slug', 'lang');
}

/** Unknown docs slugs 404 via app/[lang]/not-found.tsx instead of a runtime page. */
export const dynamicParams = false;

export async function generateMetadata(
  props: PageProps<'/[lang]/docs/[[...slug]]'>,
): Promise<Metadata> {
  const params = await props.params;
  const page = source.getPage(params.slug, params.lang);
  if (!page) notFound();

  const image = getPageImage(page).url;
  // Without its own `alternates`, a docs page inherits the [lang] layout's
  // canonical and hreflang, which point at the home page.
  const en = source.getPage(params.slug, 'en')?.url;
  const es = source.getPage(params.slug, 'es')?.url;
  const languages: Record<string, string> = {};
  if (en) languages.en = en;
  if (es) languages.es = es;
  if (en) languages['x-default'] = en;
  return {
    title: page.data.title,
    description: page.data.description,
    alternates: { canonical: page.url, languages },
    openGraph: {
      title: page.data.title,
      description: page.data.description,
      url: page.url,
      locale: params.lang === 'es' ? 'es_ES' : 'en_US',
      alternateLocale: params.lang === 'es' ? ['en_US'] : ['es_ES'],
      images: image,
    },
    twitter: {
      card: 'summary_large_image',
      title: page.data.title,
      description: page.data.description,
      images: image,
    },
  };
}
