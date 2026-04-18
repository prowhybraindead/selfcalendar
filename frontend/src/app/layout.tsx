import type { Metadata } from 'next';
import { Orbitron, Space_Grotesk } from 'next/font/google';
import './globals.css';
import { AppProviders } from './providers';

const headingFont = Orbitron({
  variable: '--font-heading',
  subsets: ['latin'],
  weight: ['600', '700'],
});

const bodyFont = Space_Grotesk({
  variable: '--font-body',
  subsets: ['latin'],
  weight: ['400', '500', '600'],
});

export const metadata: Metadata = {
  title: 'Self Calendar',
  description: 'GenZ anime glassmorphism subscription + timeline manager',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang='en' className='dark'>
      <body className={`${headingFont.variable} ${bodyFont.variable} bg-app-bg text-white`}>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
