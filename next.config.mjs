/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  async rewrites() { return [{ source: "/maps", destination: "/maps.html" }]; },
};

export default nextConfig;
