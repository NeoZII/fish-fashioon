// Discord shows the fit builder in a frame and adds frame_id to the address.
const IN_DISCORD = [{ type: 'query', key: 'frame_id' }]
const DISCORD_FRAME = [
  {
    key: 'Content-Security-Policy',
    value: "frame-ancestors 'self' https://discord.com https://*.discord.com https://*.discordsays.com; base-uri 'self'; object-src 'none'",
  },
]

/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    // Fail the build on type errors instead of shipping broken code silently.
    ignoreBuildErrors: false,
  },
  images: {
    unoptimized: true,
  },
  // Basic hardening for every page: no MIME sniffing, no framing by other
  // sites except v0's editor (clickjacking), referrers trimmed to the origin, unused device APIs off.
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Content-Security-Policy', value: "frame-ancestors 'self' https://v0.app https://*.v0.app https://v0.dev https://*.v0.dev https://vercel.com; base-uri 'self'; object-src 'none'" },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
        ],
      },
      // Only the fit builder may be framed by Discord. Later entries win.
      { source: '/', has: IN_DISCORD, headers: DISCORD_FRAME },
      { source: '/fit-builder/:path*', headers: DISCORD_FRAME },
    ]
  },
  // Discord opens the app at "/", so send that one case to the fit builder.
  async rewrites() {
    return { beforeFiles: [{ source: '/', has: IN_DISCORD, destination: '/fit-builder/index.html' }] }
  },
  // The fit builder is a static page; give it a short address to share.
  async redirects() {
    return [
      { source: '/fit-builder', destination: '/fit-builder/index.html', permanent: false },
      { source: '/fit-builder/terms.html', destination: '/terms', permanent: true },
      { source: '/fit-builder/privacy.html', destination: '/privacy', permanent: true },
    ]
  },
  // Files read from disk by the share-preview routes.
  outputFileTracingExcludes: { '/fit/**': ['./public/fit-builder/p/**'] },
  outputFileTracingIncludes: {
    '/fit/**': ['./assets/fonts/**', './public/fit-builder/index.html', './public/fit-builder/pieces.json', './public/fit-builder/t/**'],
    '/api/fit-prices': ['./public/fit-builder/pieces.json'],
    '/item/**': ['./assets/fonts/**'],
    '/list/**': ['./assets/fonts/**'],
    '/week/**': ['./assets/fonts/**'],
    '/api/cron/drop-alerts': ['./assets/fonts/**'],
  },
}

export default nextConfig
