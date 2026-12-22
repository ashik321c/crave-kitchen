import type { NextConfig } from 'next';

const csp = [
  "default-src 'self'",
  // The staff screens are a tested single-file app with inline script/style (logged deviation, see SECURITY-LOG).
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "connect-src 'self'",
  "font-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'same-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
];

const config: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      { source: '/staff-sw.js', headers: [
        { key: 'Cache-Control', value: 'no-cache, must-revalidate' },
        { key: 'Content-Type', value: 'application/javascript; charset=utf-8' },
      ] },
      { source: '/staff.webmanifest', headers: [
        { key: 'Content-Type', value: 'application/manifest+json' },
      ] },
    ];
  },
  async rewrites() {
    return [{ source: '/staff', destination: '/staff.html' }];
  },
};

export default config;
