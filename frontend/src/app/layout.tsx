import type { Metadata, Viewport } from 'next';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import { Fraunces } from 'next/font/google';
import { VercelAnalytics } from '@/components/VercelAnalytics';
import './globals.css';

const fraunces = Fraunces({ subsets: ['latin'], variable: '--font-fraunces', display: 'swap' });

export const metadata: Metadata = {
  title: 'FalsePay — Open Payments review for clinicians',
  description:
    'Review CMS Open Payments records, see which entries an AI model flagged as unusual, and prepare dispute notices.',
  robots: 'noindex',
};

export const viewport: Viewport = {
  themeColor: '#09090b',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${GeistSans.variable} ${GeistMono.variable} ${fraunces.variable}`}
    >
      <body className={GeistSans.className}>
        {children}
        <VercelAnalytics />
      </body>
    </html>
  );
}
