import { BottomGlassNavbar } from '@/components/navigation/bottom-glass-navbar';
import { Locale } from '@/lib/store/language-store';
import React from 'react';

export default async function TabsLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: Locale }>;
}) {
  const { locale } = await params;
  return (
    <main className='relative min-h-screen px-4 pb-28 pt-5'>
      <div className='mx-auto w-full max-w-md'>{children}</div>
      <BottomGlassNavbar locale={locale} />
    </main>
  );
}