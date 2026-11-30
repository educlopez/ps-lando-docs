import { lang } from 'next/root-params';
import { isLocale, type Locale } from '@/lib/i18n';

/** Locale for [lang]/not-found.tsx — [lang] is the root layout param. */
export async function getNotFoundLocale(): Promise<Locale> {
  const value = await lang();
  return isLocale(value) ? value : 'en';
}
