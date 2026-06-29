'use client'

import { useState, useEffect, useCallback } from 'react'
import AdminLayout from '@/components/AdminLayout'
import AuthGuard from '@/components/AuthGuard'
import { Button, Table, Modal, Badge } from '@/components/ui'
import { rbacApi, Role, Permission } from '@/lib/api'

export default function RolesPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <RolesContent />
      </AdminLayout>
    </AuthGuard>
  )
}

function RolesContent() {
  const [roles, setRoles] = useState<Role[]>([])
  const [permissions, setPermissions] = useState<Permission[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Role | null>(null)
  const [form, setForm] = useState({ code: '', name: '', description: '' })
  const [submitting, setSubmitting] = useState(false)
  const [permModal, setPermModal] = useState<Role | null>(null)
  const [selectedPerms, setSelectedPerms] = useState<string[]>([])

  const fetchRoles = useCallback(async () => {
    setLoading(true)
    try {
      const list = await rbacApi.listRoles()
      setRoles(list || [])
    } catch { /* ignore */ }
    setLoading(false)
  }, [])

  useEffect(() => { fetchRoles() }, [fetchRoles])
  useEffect(() => { rbacApi.listPermissions().then(setPermissions).catch(() => {}) }, [])

  const openCreate = () => {
    setEditing(null)
    setForm({ code: '', name: '', description: '' })
    setModalOpen(true)
  }

  const openEdit = (role: Role) => {
    setEditing(role)
    setForm({ code: role.code, name: role.name, description: role.description })
    setModalOpen(true)
  }

  const handleSubmit = async () => {
    setSubmitting(true)
    try {
      if (editing) {
        await rbacApi.updateRole(editing.id, { name: form.name, description: form.description })
      } else {
        await rbacApi.createRole(form)
      }
      setModalOpen(false)
      fetchRoles()
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : '操作失败')
    }
    setSubmitting(false)
  }

  const handleDelete = async (role: Role) => {
    if (role.is_system) { alert('系统角色不可删除'); return }
    if (!confirm(`确定删除角色 "${role.name}"？`)) return
    try {
      await rbacApi.deleteRole(role.id)
      fetchRoles()
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : '操作失败')
    }
  }

  const openPermissions = async (role: Role) => {
    try {
      const detail = await rbacApi.getRole(role.id)
      setSelectedPerms(detail.permissions?.map((p) => p.code) || [])
      setPermModal(detail)
    } catch { /* ignore */ }
  }

  const handleSavePerms = async () => {
    if (!permModal) return
    try {
      await rbacApi.setRolePermissions(permModal.id, selectedPerms)
      setPermModal(null)
      fetchRoles()
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : '操作失败')
    }
  }

  const togglePerm = (code: string) => {
    setSelectedPerms((prev) => prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code])
  }

  // Group permissions
  const permGroups = permissions.reduce((acc, p) => {
    if (!acc[p.group]) acc[p.group] = []
    acc[p.group].push(p)
    return acc
  }, {} as Record<string, Permission[]>)

  const columns = [
    { key: 'id', title: 'ID' },
    { key: 'code', title: '编码' },
    { key: 'name', title: '名称' },
    { key: 'description', title: '描述' },
    { key: 'is_system', title: '类型', render: (r: Role) => (
      <Badge variant={r.is_system ? 'info' : 'default'}>{r.is_system ? '系统' : '自定义'}</Badge>
    )},
    { key: 'actions', title: '操作', render: (r: Role) => (
      <div className="flex gap-2">
        <button className="text-primary-600 hover:underline text-xs" onClick={() => openEdit(r)}>编辑</button>
        <button className="text-blue-600 hover:underline text-xs" onClick={() => openPermissions(r)}>权限</button>
        {!r.is_system && <button className="text-red-600 hover:underline text-xs" onClick={() => handleDelete(r)}>删除</button>}
      </div>
    )},
  ]

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">角色与权限</h2>
        <Button onClick={openCreate}>新建角色</Button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <Table columns={columns} data={roles} loading={loading} />
      </div>

      {/* Create/Edit Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? '编辑角色' : '新建角色'}>
        <div className="space-y-4">
          {!editing && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">编码</label>
              <input className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">名称</label>
            <input className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">描述</label>
            <input className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>取消</Button>
            <Button loading={submitting} onClick={handleSubmit}>确定</Button>
          </div>
        </div>
      </Modal>

      {/* Permissions Modal */}
      <Modal open={permModal !== null} onClose={() => setPermModal(null)} title={`权限配置 - ${permModal?.name || ''}`} width="max-w-2xl">
        <div className="space-y-4">
          {Object.entries(permGroups).map(([group, perms]) => (
            <div key={group}>
              <h4 className="text-sm font-semibold text-gray-700 mb-2">{group}</h4>
              <div className="grid grid-cols-2 gap-2">
                {perms.map((p) => (
                  <label key={p.code} className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedPerms.includes(p.code)}
                      onChange={() => togglePerm(p.code)}
                      className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                    />
                    {p.name}
                  </label>
                ))}
              </div>
            </div>
          ))}
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
            <Button variant="secondary" onClick={() => setPermModal(null)}>取消</Button>
            <Button onClick={handleSavePerms}>保存</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
