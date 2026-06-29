/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  output: 'export',
  images: {
    unoptimized: true,
  },
  // 管理后台使用 nginx SPA fallback，不需要预渲染动态路由
  trailingSlash: true,
}

export default nextConfig
