'use client'

import { useState, useEffect, useCallback } from 'react'
import AdminLayout from '@/components/AdminLayout'
import AuthGuard from '@/components/AuthGuard'
import { Button, Table, Pagination, Modal, Badge } from '@/components/ui'
import { announcementsApi, Announcement } from '@/lib/api'

export default function AnnouncementsPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <AnnouncementsContent />
      </AdminLayout>
    </AuthGuard>
  )
}

function AnnouncementsContent() {
  const [data, setData] = useState<Announcement[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [typeFilter, setTypeFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Announcement | null>(null)
  const [form, setForm] = useState({
    type: 'site' as string,
    title: '',
    content: '',
    status: 'draft',
    priority: 0,
    starts_at: '',
    ends_at: '',
  })
  const [submitting, setSubmitting] = useState(false)

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const res = await announcementsApi.list(page, 20, typeFilter, statusFilter)
      setData(res.list || [])
      setTotal(res.total)
    } catch { /* ignore */ }
    setLoading(false)
  }, [page, typeFilter, statusFilter])

  useEffect(() => { fetchData() }, [fetchData])

  const openCreate = () => {
    setEditing(null)
    setForm({ type: 'site', title: '', content: '', status: 'draft', priority: 0, starts_at: '', ends_at: '' })
    setModalOpen(true)
  }

  const openEdit = (a: Announcement) => {
    setEditing(a)
    setForm({
      type: a.type,
      title: a.title,
      content: a.content,
      status: a.status,
      priority: a.priority,
      starts_at: a.starts_at ? a.starts_at.slice(0, 16) : '',
      ends_at: a.ends_at ? a.ends_at.slice(0, 16) : '',
    })
    setModalOpen(true)
  }

  const handleSubmit = async () => {
    setSubmitting(true)
    const payload = {
      ...form,
      starts_at: form.starts_at || undefined,
      ends_at: form.ends_at || undefined,
    }
    try {
      if (editing) {
        await announcementsApi.update(editing.id, payload)
      } else {
        await announcementsApi.create(payload)
      }
      setModalOpen(false)
      fetchData()
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : '操作失败')
    }
    setSubmitting(false)
  }

  const handleDelete = async (id: number) => {
    if (!confirm('确定删除该公告？')) return
    try {
      await announcementsApi.delete(id)
      fetchData()
    } catch (e: unknown) { alert(e instanceof Error ? e.message : '操作失败') }
  }

  const columns = [
    { key: 'id', title: 'ID' },
    { key: 'type', title: '类型', render: (r: Announcement) => (
      <Badge variant={r.type === 'site' ? 'info' : 'default'}>{r.type === 'site' ? '首页' : '控制台'}</Badge>
    )},
    { key: 'title', title: '标题' },
    { key: 'status', title: '状态', render: (r: Announcement) => (
      <Badge variant={r.status === 'published' ? 'success' : 'default'}>
        {r.status === 'published' ? '已发布' : '草稿'}
      </Badge>
    )},
    { key: 'priority', title: '优先级' },
    { key: 'author_name', title: '作者' },
    { key: 'created_at', title: '创建时间', render: (r: Announcement) => new Date(r.created_at).toLocaleString('zh-CN') },
    { key: 'actions', title: '操作', render: (r: Announcement) => (
      <div className="flex gap-2">
        <button className="text-primary-600 hover:underline text-xs" onClick={() => openEdit(r)}>编辑</button>
        <button className="text-red-600 hover:underline text-xs" onClick={() => handleDelete(r.id)}>删除</button>
      </div>
    )},
  ]

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">公告管理</h2>
        <Button onClick={openCreate}>新建公告</Button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="flex gap-3 mb-4">
          <select value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1) }} className="px-3 py-2 border border-gray-300 rounded-lg text-sm">
            <option value="">全部类型</option>
            <option value="site">首页</option>
            <option value="console">控制台</option>
          </select>
          <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1) }} className="px-3 py-2 border border-gray-300 rounded-lg text-sm">
            <option value="">全部状态</option>
            <option value="draft">草稿</option>
            <option value="published">已发布</option>
          </select>
        </div>
        <Table columns={columns} data={data} loading={loading} />
        <Pagination page={page} pageSize={20} total={total} onChange={setPage} />
      </div>

      {/* Create/Edit Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? '编辑公告' : '新建公告'} width="max-w-2xl">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">类型</label>
              <select className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} disabled={!!editing}>
                <option value="site">首页</option>
                <option value="console">控制台</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">状态</label>
              <select className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="draft">草稿</option>
                <option value="published">已发布</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">标题</label>
            <input className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">内容</label>
            <textarea className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm min-h-[120px]" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">优先级</label>
              <input type="number" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" value={form.priority} onChange={(e) => setForm({ ...form, priority: parseInt(e.target.value) || 0 })} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">开始时间</label>
              <input type="datetime-local" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" value={form.starts_at} onChange={(e) => setForm({ ...form, starts_at: e.target.value })} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">结束时间</label>
              <input type="datetime-local" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" value={form.ends_at} onChange={(e) => setForm({ ...form, ends_at: e.target.value })} />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>取消</Button>
            <Button loading={submitting} onClick={handleSubmit}>确定</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
