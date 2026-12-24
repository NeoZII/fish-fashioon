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
    ]
  },
  // The fit builder is a static page; give it a short address to share.
  async redirects() {
    return [{ source: '/fit-builder', destination: '/fit-builder/index.html', permanent: false }]
  },
  // Fonts read from disk by the share-preview image routes.
  outputFileTracingIncludes: {
    '/item/**': ['./assets/fonts/**'],
    '/list/**': ['./assets/fonts/**'],
    '/week/**': ['./assets/fonts/**'],
  },
}

export default nextConfig
