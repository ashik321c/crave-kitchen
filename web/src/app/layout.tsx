import type { Metadata, Viewport } from 'next';
import { Caveat, Kalam } from 'next/font/google';
import './globals.css';

// Chalk-board handwriting for the customer menu (self-hosted by Next.js, no requests to Google from browsers).
const chalk = Caveat({ subsets: ['latin'], weight: ['600', '700'], variable: '--font-caveat', display: 'swap' });
const hand = Kalam({ subsets: ['latin'], weight: ['400', '700'], variable: '--font-kalam', display: 'swap' });

export const metadata: Metadata = { title: 'CREV KITCHEN', description: 'Order from your table' };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#1C3527' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${chalk.variable} ${hand.variable}`}>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
