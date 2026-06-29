'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import AdminLayout from '@/components/AdminLayout'
import AuthGuard from '@/components/AuthGuard'
import { Button, Table, Pagination, Badge } from '@/components/ui'
import { usersApi } from '@/lib/api'

interface User {
  id: number
  username: string
  nickname: string
  email: string
  phone: string
  status: string
  created_at: string
  [key: string]: unknown
}

export default function UsersPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <UsersContent />
      </AdminLayout>
    </AuthGuard>
  )
}

function UsersContent() {
  const [data, setData] = useState<User[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(true)

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const res = await usersApi.list(page, 20, keyword, status) as { list: User[]; total: number }
      setData(res.list || [])
      setTotal(res.total)
    } catch { /* ignore */ }
    setLoading(false)
  }, [page, keyword, status])

  useEffect(() => { fetchData() }, [fetchData])

  const handleBan = async (id: number) => {
    if (!confirm('确定封禁该用户？')) return
    try {
      await usersApi.ban(id)
      fetchData()
    } catch (e: unknown) { alert(e instanceof Error ? e.message : '操作失败') }
  }

  const handleUnban = async (id: number) => {
    if (!confirm('确定解封该用户？')) return
    try {
      await usersApi.unban(id)
      fetchData()
    } catch (e: unknown) { alert(e instanceof Error ? e.message : '操作失败') }
  }

  const handleResetPw = async (id: number) => {
    if (!confirm('确定重置该用户密码？')) return
    try {
      const res = await usersApi.resetPassword(id) as { new_password?: string }
      alert(`密码已重置${res?.new_password ? '：' + res.new_password : ''}`)
    } catch (e: unknown) { alert(e instanceof Error ? e.message : '操作失败') }
  }

  const columns = [
    { key: 'id', title: 'ID' },
    { key: 'username', title: '用户名' },
    { key: 'nickname', title: '昵称' },
    { key: 'email', title: '邮箱' },
    { key: 'status', title: '状态', render: (r: User) => (
      <Badge variant={r.status === 'active' ? 'success' : r.status === 'banned' ? 'danger' : 'default'}>
        {r.status === 'active' ? '正常' : r.status === 'banned' ? '封禁' : r.status}
      </Badge>
    )},
    { key: 'created_at', title: '注册时间', render: (r: User) => new Date(r.created_at).toLocaleString('zh-CN') },
    { key: 'actions', title: '操作', render: (r: User) => (
      <div className="flex gap-2">
        <Link href={`/users/${r.id}`} className="text-primary-600 hover:underline text-xs">详情</Link>
        {r.status === 'active' && <button className="text-red-600 hover:underline text-xs" onClick={() => handleBan(r.id)}>封禁</button>}
        {r.status === 'banned' && <button className="text-green-600 hover:underline text-xs" onClick={() => handleUnban(r.id)}>解封</button>}
        <button className="text-gray-600 hover:underline text-xs" onClick={() => handleResetPw(r.id)}>重置密码</button>
      </div>
    )},
  ]

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-6">用户管理</h2>
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="flex gap-3 mb-4">
          <input type="text" placeholder="搜索用户..." value={keyword} onChange={(e) => { setKeyword(e.target.value); setPage(1) }} className="px-3 py-2 border border-gray-300 rounded-lg text-sm w-64" />
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }} className="px-3 py-2 border border-gray-300 rounded-lg text-sm">
            <option value="">全部状态</option>
            <option value="active">正常</option>
            <option value="banned">封禁</option>
          </select>
        </div>
        <Table columns={columns} data={data} loading={loading} />
        <Pagination page={page} pageSize={20} total={total} onChange={setPage} />
      </div>
    </div>
  )
}
