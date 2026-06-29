'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useParams, useRouter } from 'next/navigation'
import AdminLayout from '@/components/AdminLayout'
import AuthGuard from '@/components/AuthGuard'
import { Button } from '@/components/ui'
import { blogsApi, Blog } from '@/lib/api'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

export default function BlogEditClient() {
  return (
    <AuthGuard>
      <AdminLayout>
        <BlogEditContent />
      </AdminLayout>
    </AuthGuard>
  )
}

function BlogEditContent() {
  const params = useParams()
  const router = useRouter()
  const id = params.id as string
  const isNew = id === 'new'

  const [form, setForm] = useState({
    title: '',
    content: '',
    summary: '',
    cover_image: '',
    tags: '',
    status: 'draft',
  })
  const [loading, setLoading] = useState(!isNew)
  const [saving, setSaving] = useState(false)
  const [preview, setPreview] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const fetchBlog = useCallback(async () => {
    if (isNew) return
    try {
      const blog: Blog = await blogsApi.get(Number(id))
      setForm({
        title: blog.title,
        content: blog.content,
        summary: blog.summary,
        cover_image: blog.cover_image,
        tags: blog.tags,
        status: blog.status,
      })
    } catch { router.push('/blogs') }
    setLoading(false)
  }, [id, isNew, router])

  useEffect(() => { fetchBlog() }, [fetchBlog])

  const handleSave = async (status?: string) => {
    setSaving(true)
    const payload = { ...form, ...(status ? { status } : {}) }
    try {
      if (isNew) {
        const blog = await blogsApi.create(payload)
        router.push(`/blogs/${blog.id}`)
      } else {
        await blogsApi.update(Number(id), payload)
      }
      alert('保存成功')
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : '保存失败')
    }
    setSaving(false)
  }

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const res = await blogsApi.upload(file)
      const md = `![${file.name}](${res.url})`
      setForm((prev) => ({ ...prev, content: prev.content + '\n' + md }))
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : '上传失败')
    }
  }

  if (loading) {
    return <div className="flex items-center justify-center py-12"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600" /></div>
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">{isNew ? '新建博客' : '编辑博客'}</h2>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => router.push('/blogs')}>返回</Button>
          <Button variant="secondary" loading={saving} onClick={() => handleSave()}>保存草稿</Button>
          <Button loading={saving} onClick={() => handleSave('published')}>发布</Button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">标题</label>
          <input className="w-full px-3 py-2 border border-gray-300 rounded-lg" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">摘要</label>
            <input className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">标签（逗号分隔）</label>
            <input className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">封面图 URL</label>
            <input className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" value={form.cover_image} onChange={(e) => setForm({ ...form, cover_image: e.target.value })} />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-sm font-medium text-gray-700">内容（Markdown）</label>
            <div className="flex gap-2">
              <button className="text-xs text-primary-600 hover:underline" onClick={() => fileRef.current?.click()}>上传图片</button>
              <button className="text-xs text-primary-600 hover:underline" onClick={() => setPreview(!preview)}>
                {preview ? '编辑' : '预览'}
              </button>
            </div>
          </div>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleUpload} />
          {preview ? (
            <div className="prose max-w-none p-4 border border-gray-200 rounded-lg min-h-[400px] bg-gray-50">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{form.content}</ReactMarkdown>
            </div>
          ) : (
            <textarea
              className="w-full px-3 py-2 border border-gray-300 rounded-lg font-mono text-sm min-h-[400px] resize-y"
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              placeholder="在这里编写 Markdown 内容..."
            />
          )}
        </div>
      </div>
    </div>
  )
}
