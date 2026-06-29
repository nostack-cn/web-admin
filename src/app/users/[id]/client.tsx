'use client'

import { useState, useEffect, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import AdminLayout from '@/components/AdminLayout'
import AuthGuard from '@/components/AuthGuard'
import { Button, Badge } from '@/components/ui'
import { usersApi } from '@/lib/api'

interface UserDetail {
  id: number
  username: string
  nickname: string
  email: string
  phone: string
  avatar: string
  status: string
  subscription_plan: string
  subscription_expires_at: string
  created_at: string
  updated_at: string
  [key: string]: unknown
}

export default function UserDetailClient() {
  return (
    <AuthGuard>
      <AdminLayout>
        <UserDetailContent />
      </AdminLayout>
    </AuthGuard>
  )
}

function UserDetailContent() {
  const params = useParams()
  const router = useRouter()
  const id = Number(params.id)
  const [user, setUser] = useState<UserDetail | null>(null)
  const [loading, setLoading] = useState(true)

  const fetchUser = useCallback(async () => {
    try {
      const res = await usersApi.get(id) as UserDetail
      setUser(res)
    } catch {
      router.push('/users')
    }
    setLoading(false)
  }, [id, router])

  useEffect(() => { fetchUser() }, [fetchUser])

  const handleBan = async () => {
    if (!confirm('确定封禁该用户？')) return
    try {
      await usersApi.ban(id)
      fetchUser()
    } catch (e: unknown) { alert(e instanceof Error ? e.message : '操作失败') }
  }

  const handleUnban = async () => {
    if (!confirm('确定解封该用户？')) return
    try {
      await usersApi.unban(id)
      fetchUser()
    } catch (e: unknown) { alert(e instanceof Error ? e.message : '操作失败') }
  }

  const handleResetPw = async () => {
    if (!confirm('确定重置该用户密码？')) return
    try {
      const res = await usersApi.resetPassword(id) as { new_password?: string }
      alert(`密码已重置${res?.new_password ? '：' + res.new_password : ''}`)
    } catch (e: unknown) { alert(e instanceof Error ? e.message : '操作失败') }
  }

  if (loading) {
    return <div className="flex items-center justify-center py-12"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600" /></div>
  }

  if (!user) return null

  const fields: { label: string; value: string }[] = [
    { label: 'ID', value: String(user.id) },
    { label: '用户名', value: user.username || '-' },
    { label: '昵称', value: user.nickname || '-' },
    { label: '邮箱', value: user.email || '-' },
    { label: '手机', value: user.phone || '-' },
    { label: '订阅计划', value: user.subscription_plan || '无' },
    { label: '订阅到期', value: user.subscription_expires_at ? new Date(user.subscription_expires_at).toLocaleString('zh-CN') : '-' },
    { label: '注册时间', value: new Date(user.created_at).toLocaleString('zh-CN') },
    { label: '更新时间', value: new Date(user.updated_at).toLocaleString('zh-CN') },
  ]

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">用户详情</h2>
        <Button variant="secondary" onClick={() => router.push('/users')}>返回</Button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-center gap-4 mb-6 pb-6 border-b border-gray-100">
          <div className="w-16 h-16 rounded-full bg-gray-200 flex items-center justify-center text-2xl text-gray-500 overflow-hidden">
            {user.avatar ? <img src={user.avatar} alt="" className="w-full h-full object-cover" /> : '👤'}
          </div>
          <div>
            <h3 className="text-lg font-semibold text-gray-900">{user.nickname || user.username}</h3>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant={user.status === 'active' ? 'success' : user.status === 'banned' ? 'danger' : 'default'}>
                {user.status === 'active' ? '正常' : user.status === 'banned' ? '封禁' : user.status}
              </Badge>
            </div>
          </div>
        </div>

        <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
          {fields.map((f) => (
            <div key={f.label}>
              <dt className="text-sm font-medium text-gray-500">{f.label}</dt>
              <dd className="mt-1 text-sm text-gray-900">{f.value}</dd>
            </div>
          ))}
        </dl>

        <div className="flex gap-3 mt-8 pt-6 border-t border-gray-100">
          {user.status === 'active' && (
            <Button variant="danger" onClick={handleBan}>封禁用户</Button>
          )}
          {user.status === 'banned' && (
            <Button onClick={handleUnban}>解封用户</Button>
          )}
          <Button variant="secondary" onClick={handleResetPw}>重置密码</Button>
        </div>
      </div>
    </div>
  )
}
