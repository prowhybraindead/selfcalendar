import { DashboardScreen } from '@/components/dashboard/dashboard-screen';
import type { Locale } from '@/lib/store/language-store';

export default async function HomePage({ params }: { params: Promise<{ locale: Locale }> }) {
  const { locale } = await params;
  return <DashboardScreen locale={locale} />;
}
