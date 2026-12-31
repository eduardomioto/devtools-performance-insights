/** @type {import('next').NextConfig} */
const nextConfig = {
  // Next 16 no longer runs ESLint during `next build`; lint with `yarn lint`.
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
