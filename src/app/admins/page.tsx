'use client'

import { useState, useEffect, useCallback } from 'react'
import AdminLayout from '@/components/AdminLayout'
import AuthGuard from '@/components/AuthGuard'
import { Button, Table, Pagination, Modal, Badge } from '@/components/ui'
import { adminsApi, rbacApi, Admin, Role } from '@/lib/api'

export default function AdminsPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <AdminsContent />
      </AdminLayout>
    </AuthGuard>
  )
}

function AdminsContent() {
  const [data, setData] = useState<Admin[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [keyword, setKeyword] = useState('')
  const [loading, setLoading] = useState(true)
  const [roles, setRoles] = useState<Role[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Admin | null>(null)
  const [form, setForm] = useState({ username: '', password: '', name: '', email: '', role_id: 0 })
  const [submitting, setSubmitting] = useState(false)
  const [pwModal, setPwModal] = useState<number | null>(null)
  const [newPw, setNewPw] = useState('')

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const res = await adminsApi.list(page, 20, keyword)
      setData(res.list || [])
      setTotal(res.total)
    } catch { /* ignore */ }
    setLoading(false)
  }, [page, keyword])

  useEffect(() => { fetchData() }, [fetchData])
  useEffect(() => { rbacApi.listRoles().then(setRoles).catch(() => {}) }, [])

  const openCreate = () => {
    setEditing(null)
    setForm({ username: '', password: '', name: '', email: '', role_id: roles[0]?.id || 0 })
    setModalOpen(true)
  }

  const openEdit = (admin: Admin) => {
    setEditing(admin)
    setForm({ username: admin.username, password: '', name: admin.name, email: admin.email, role_id: admin.role_id })
    setModalOpen(true)
  }

  const handleSubmit = async () => {
    setSubmitting(true)
    try {
      if (editing) {
        await adminsApi.update(editing.id, { name: form.name, email: form.email, role_id: form.role_id })
      } else {
        await adminsApi.create(form)
      }
      setModalOpen(false)
      fetchData()
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : '操作失败')
    }
    setSubmitting(false)
  }

  const toggleStatus = async (admin: Admin) => {
    const next = admin.status === 'active' ? 'disabled' : 'active'
    if (!confirm(`确定${next === 'disabled' ? '禁用' : '启用'}该管理员？`)) return
    try {
      await adminsApi.setStatus(admin.id, next)
      fetchData()
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : '操作失败')
    }
  }

  const handleResetPw = async () => {
    if (!pwModal || !newPw) return
    try {
      await adminsApi.resetPassword(pwModal, newPw)
      setPwModal(null)
      setNewPw('')
      alert('密码重置成功')
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : '操作失败')
    }
  }

  const columns = [
    { key: 'id', title: 'ID' },
    { key: 'username', title: '用户名' },
    { key: 'name', title: '姓名' },
    { key: 'email', title: '邮箱' },
    { key: 'role', title: '角色', render: (r: Admin) => r.role?.name || '-' },
    { key: 'status', title: '状态', render: (r: Admin) => (
      <Badge variant={r.status === 'active' ? 'success' : 'danger'}>
        {r.status === 'active' ? '正常' : '已禁用'}
      </Badge>
    )},
    { key: 'actions', title: '操作', render: (r: Admin) => (
      <div className="flex gap-2">
        <button className="text-primary-600 hover:underline text-xs" onClick={() => openEdit(r)}>编辑</button>
        <button className="text-yellow-600 hover:underline text-xs" onClick={() => toggleStatus(r)}>
          {r.status === 'active' ? '禁用' : '启用'}
        </button>
        <button className="text-gray-600 hover:underline text-xs" onClick={() => setPwModal(r.id)}>重置密码</button>
      </div>
    )},
  ]

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">管理员管理</h2>
        <Button onClick={openCreate}>新建管理员</Button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="mb-4">
          <input
            type="text"
            placeholder="搜索用户名/姓名..."
            value={keyword}
            onChange={(e) => { setKeyword(e.target.value); setPage(1) }}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm w-64"
          />
        </div>
        <Table columns={columns} data={data} loading={loading} />
        <Pagination page={page} pageSize={20} total={total} onChange={setPage} />
      </div>

      {/* Create/Edit Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? '编辑管理员' : '新建管理员'}>
        <div className="space-y-4">
          {!editing && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">用户名</label>
                <input className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">密码</label>
                <input type="password" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              </div>
            </>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">姓名</label>
            <input className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">邮箱</label>
            <input type="email" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">角色</label>
            <select className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" value={form.role_id} onChange={(e) => setForm({ ...form, role_id: Number(e.target.value) })}>
              {roles.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>取消</Button>
            <Button loading={submitting} onClick={handleSubmit}>确定</Button>
          </div>
        </div>
      </Modal>

      {/* Reset Password Modal */}
      <Modal open={pwModal !== null} onClose={() => { setPwModal(null); setNewPw('') }} title="重置密码">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">新密码（至少8位）</label>
            <input type="password" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" value={newPw} onChange={(e) => setNewPw(e.target.value)} />
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" onClick={() => { setPwModal(null); setNewPw('') }}>取消</Button>
            <Button onClick={handleResetPw} disabled={newPw.length < 8}>确定</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
