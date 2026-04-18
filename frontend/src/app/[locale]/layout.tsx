import { notFound } from 'next/navigation';
import { supportedLocales } from '@/i18n';

export function generateStaticParams() {
  return supportedLocales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const resolvedParams = await params;
  if (!supportedLocales.includes(resolvedParams.locale as 'en' | 'vi')) {
    notFound();
  }

  return children;
}
