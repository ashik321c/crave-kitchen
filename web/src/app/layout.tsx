import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';

// Bundle the menu fonts so a build needs no Google Fonts connection.
const chalk = localFont({ src: [
  { path: './fonts/caveat-latin-600-normal.woff2', weight: '600' },
  { path: './fonts/caveat-latin-700-normal.woff2', weight: '700' }
], variable: '--font-caveat', display: 'swap' });
const hand = localFont({ src: [
  { path: './fonts/kalam-latin-400-normal.woff2', weight: '400' },
  { path: './fonts/kalam-latin-700-normal.woff2', weight: '700' }
], variable: '--font-kalam', display: 'swap' });

export const metadata: Metadata = { title: 'CRAVE KITCHEN', description: 'Order from your table' };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#1C3527' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${chalk.variable} ${hand.variable}`}>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
