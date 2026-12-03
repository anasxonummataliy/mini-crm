import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Docker build uses 'standalone'; Vercel uses its native Next.js output
  ...(process.env.DOCKER_BUILD === 'true' ? { output: 'standalone' } : {}),
};

export default nextConfig;
