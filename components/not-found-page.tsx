import Link from 'next/link';

export function NotFoundPage({ homeHref = '/' }: { homeHref?: string }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-24 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">Page not found</h1>
      <p className="text-fd-muted-foreground">This URL is not part of the site.</p>
      <Link
        href={homeHref}
        className="text-fd-primary hover:underline underline-offset-2"
      >
        Back to home
      </Link>
    </main>
  );
}
