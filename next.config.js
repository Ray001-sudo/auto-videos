/** @type {import('next').NextConfig} */
const nextConfig = {
  // Move 'pg' and 'drizzle-orm' here (formerly in experimental)
  serverExternalPackages: ['pg', 'drizzle-orm'],

  images: {
    // Replaces 'domains' with the more secure 'remotePatterns'
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
      },
      {
        protocol: 'https',
        hostname: 'avatars.githubusercontent.com',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
    ],
  },

  // This silences the "inferred workspace root" warning
  turbopack: {
    root: __dirname,
  },
};

module.exports = nextConfig;