import BlogEditClient from './client'

// static export 需要此函数；运行时通过 nginx SPA fallback 处理任意 id
export function generateStaticParams() {
  return [{ id: 'new' }]
}

export default function BlogEditPage() {
  return <BlogEditClient />
}
