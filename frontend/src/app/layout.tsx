import type { Metadata, Viewport } from 'next';
import { GeistSans } from 'geist/font/sans';
import { GeistMono } from 'geist/font/mono';
import { Fraunces } from 'next/font/google';
import { DEFAULT_THEME, THEMES, THEME_STORAGE_KEY } from '@/lib/themes';
import './globals.css';

const fraunces = Fraunces({ subsets: ['latin'], variable: '--font-fraunces', display: 'swap' });

export const metadata: Metadata = {
  title: 'FalsePay — Open Payments review for clinicians',
  description:
    'Review CMS Open Payments records, see which entries an AI model flagged as unusual, and prepare dispute notices.',
  robots: 'noindex',
};

export const viewport: Viewport = {
  themeColor: '#f6f6fb',
};

// Applies the saved (or ?theme=) palette before first paint to avoid a flash.
const themeScript = `(function(){try{var t=new URLSearchParams(location.search).get('theme')||localStorage.getItem('${THEME_STORAGE_KEY}');if(${JSON.stringify(THEMES.map((theme) => theme.id))}.indexOf(t)>-1){document.documentElement.dataset.theme=t;localStorage.setItem('${THEME_STORAGE_KEY}',t);}}catch(e){}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-theme={DEFAULT_THEME}
      className={`${GeistSans.variable} ${GeistMono.variable} ${fraunces.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className={GeistSans.className}>{children}</body>
    </html>
  );
}
