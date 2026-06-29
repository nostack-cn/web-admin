'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import AdminLayout from '@/components/AdminLayout'
import AuthGuard from '@/components/AuthGuard'
import { Button, Table, Pagination, Badge } from '@/components/ui'
import { blogsApi, Blog } from '@/lib/api'

export default function BlogsPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <BlogsContent />
      </AdminLayout>
    </AuthGuard>
  )
}

function BlogsContent() {
  const [data, setData] = useState<Blog[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(true)

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const res = await blogsApi.list(page, 20, status, keyword)
      setData(res.list || [])
      setTotal(res.total)
    } catch { /* ignore */ }
    setLoading(false)
  }, [page, keyword, status])

  useEffect(() => { fetchData() }, [fetchData])

  const handleDelete = async (id: number) => {
    if (!confirm('确定删除该博客？')) return
    try {
      await blogsApi.delete(id)
      fetchData()
    } catch (e: unknown) { alert(e instanceof Error ? e.message : '操作失败') }
  }

  const columns = [
    { key: 'id', title: 'ID' },
    { key: 'title', title: '标题', render: (r: Blog) => (
      <Link href={`/blogs/${r.id}`} className="text-primary-600 hover:underline">{r.title}</Link>
    )},
    { key: 'author_name', title: '作者' },
    { key: 'status', title: '状态', render: (r: Blog) => (
      <Badge variant={r.status === 'published' ? 'success' : 'default'}>
        {r.status === 'published' ? '已发布' : '草稿'}
      </Badge>
    )},
    { key: 'view_count', title: '阅读量' },
    { key: 'created_at', title: '创建时间', render: (r: Blog) => new Date(r.created_at).toLocaleString('zh-CN') },
    { key: 'actions', title: '操作', render: (r: Blog) => (
      <div className="flex gap-2">
        <Link href={`/blogs/${r.id}`} className="text-primary-600 hover:underline text-xs">编辑</Link>
        <button className="text-red-600 hover:underline text-xs" onClick={() => handleDelete(r.id)}>删除</button>
      </div>
    )},
  ]

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">博客管理</h2>
        <Link href="/blogs/new"><Button>新建博客</Button></Link>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="flex gap-3 mb-4">
          <input type="text" placeholder="搜索标题..." value={keyword} onChange={(e) => { setKeyword(e.target.value); setPage(1) }} className="px-3 py-2 border border-gray-300 rounded-lg text-sm w-64" />
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }} className="px-3 py-2 border border-gray-300 rounded-lg text-sm">
            <option value="">全部状态</option>
            <option value="draft">草稿</option>
            <option value="published">已发布</option>
          </select>
        </div>
        <Table columns={columns} data={data} loading={loading} />
        <Pagination page={page} pageSize={20} total={total} onChange={setPage} />
      </div>
    </div>
  )
}
