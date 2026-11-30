import { NotFoundPage } from '@/components/not-found-page';

/**
 * Locale 404. Wrapped by `app/[lang]/layout.tsx`, which already sets
 * <html lang> from the route param — do not emit another document shell.
 */
export default function LocaleNotFound() {
  return <NotFoundPage />;
}
