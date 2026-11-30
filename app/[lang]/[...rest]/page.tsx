import { notFound } from 'next/navigation';

/**
 * Paths like /es/does-not-exist would otherwise miss the [lang] tree.
 * Calling notFound() renders `app/[lang]/not-found.tsx` inside the locale
 * layout (html lang from the route param) with HTTP 404.
 */
export default function UnmatchedLocalePath() {
  notFound();
}
