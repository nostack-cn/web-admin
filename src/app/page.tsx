'use client'

import AdminLayout from '@/components/AdminLayout'
import AuthGuard from '@/components/AuthGuard'
import { useAuth } from '@/lib/auth'

export default function DashboardPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <DashboardContent />
      </AdminLayout>
    </AuthGuard>
  )
}

function DashboardContent() {
  const { admin } = useAuth()

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-6">仪表盘</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard title="欢迎回来" value={admin?.name || admin?.username || ''} subtitle="当前管理员" />
        <StatCard title="角色" value={admin?.role?.name || '-'} subtitle="当前角色" />
        <StatCard title="上次登录" value={admin?.last_login_at ? new Date(admin.last_login_at).toLocaleString('zh-CN') : '-'} subtitle="登录时间" />
        <StatCard title="登录 IP" value={admin?.last_login_ip || '-'} subtitle="最近来源" />
      </div>
    </div>
  )
}

function StatCard({ title, value, subtitle }: { title: string; value: string; subtitle: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <p className="text-sm font-medium text-gray-500">{title}</p>
      <p className="mt-2 text-xl font-semibold text-gray-900 truncate">{value}</p>
      <p className="mt-1 text-xs text-gray-400">{subtitle}</p>
    </div>
  )
}
