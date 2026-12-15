import { NextConfig } from 'next'

const withBundleAnalyzer = require('@next/bundle-analyzer')({
  enabled: process.env.ANALYZE === 'true',
  defaultSizes: 'gzip',
  openAnalyzer: false,
})

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  productionBrowserSourceMaps: true,
  serverExternalPackages: ['elastic-apm-node'],

  env: {
    APP: process.env.APP, // NEXT_PUBLIC_APP=$APP not working client side
  },

  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ]
  },

  async redirects() {
    return [
      {
        source: '/index',
        destination: '/',
        permanent: true,
      },
      { source: '/login/cej', destination: '/login', permanent: true },
      { source: '/login/passemploi', destination: '/login', permanent: true },
      {
        source: '/mes-jeunes/milo',
        destination: '/mes-jeunes',
        permanent: true,
      },
      {
        source: '/mes-jeunes/pole-emploi',
        destination: '/mes-jeunes',
        permanent: true,
      },
      {
        source: '/mes-jeunes/:idJeune/actions',
        destination: '/mes-jeunes/:idJeune?onglet=actions',
        permanent: true,
      },
      {
        source: '/mes-jeunes/milo/:numeroDossier',
        destination: '/api/milo/:numeroDossier',
        permanent: true,
      },
      { source: '/recherche-offres', destination: '/offres', permanent: true },
    ]
  },

  rewrites: async () => ({
    beforeFiles: [
      {
        source: '/etablissement/beneficiaires/:path*',
        destination: '/mes-jeunes/:path*',
      },
    ],
    afterFiles: [],
    fallback: [],
  }),

  compiler: {
    // https://nextjs.org/docs/advanced-features/compiler#remove-react-properties
    reactRemoveProperties: true,
  },

  turbopack: {
    rules: {
      '*.svg': {
        loaders: [
          {
            loader: '@svgr/webpack',
            options: { titleProp: true },
          },
        ],
        as: '*.js',
      },
    },
  },

  webpack(config: any, { isServer }: { isServer: boolean }) {
    // https://react-svgr.com/docs/next/
    config.module.rules.push({
      test: /\.svg$/i,
      use: [{ loader: '@svgr/webpack', options: { titleProp: true } }],
    })

    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        async_hooks: false,
      }
    }

    return config
  },

  images: {
    remotePatterns: process.env.LOGO_AUTHORIZED_URL
      ? process.env.LOGO_AUTHORIZED_URL.split(',').map((authorizedUrl) => ({
          protocol: 'https',
          hostname: authorizedUrl,
          port: '',
          search: '',
        }))
      : [],
  },
}

export default withBundleAnalyzer(nextConfig)
