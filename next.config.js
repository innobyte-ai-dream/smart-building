/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  webpack: (config, { dev }) => {
    if (dev) {
      // Skip source maps for faster dev builds
      config.devtool = 'eval';
    }
    return config;
  },
}

module.exports = nextConfig
