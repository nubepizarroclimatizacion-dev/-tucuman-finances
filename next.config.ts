import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['recharts', 'react-smooth'],
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**',
      },
    ],
  },
  devServer: {
    allowedHosts: ['https://*.cluster-lqzyk3r5hzdcaqv6zwm7wv6pwa.cloudworkstations.dev'],
  }
};

export default nextConfig;
