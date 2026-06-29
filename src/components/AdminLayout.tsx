'use client'

import { useState, ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuth } from '@/lib/auth'
import { Modal, Button } from '@/components/ui'
import { authApi } from '@/lib/api'

const navItems = [
  { label: '仪表盘', href: '/', icon: '📊' },
  { label: '管理员', href: '/admins', icon: '👤' },
  { label: '角色权限', href: '/roles', icon: '🔐' },
  { label: '用户管理', href: '/users', icon: '👥' },
  { label: '订单管理', href: '/orders', icon: '📦' },
  { label: '博客管理', href: '/blogs', icon: '📝' },
  { label: '公告管理', href: '/announcements', icon: '📢' },
  { label: '操作日志', href: '/logs', icon: '📋' },
]

export default function AdminLayout({ children }: { children: ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [pwModalOpen, setPwModalOpen] = useState(false)
  const [pwForm, setPwForm] = useState({ old_password: '', new_password: '', confirm: '' })
  const [pwSaving, setPwSaving] = useState(false)
  const pathname = usePathname()
  const { admin, logout } = useAuth()

  const handleChangePassword = async () => {
    if (pwForm.new_password !== pwForm.confirm) {
      alert('两次输入的新密码不一致')
      return
    }
    if (pwForm.new_password.length < 8) {
      alert('新密码至少 8 位')
      return
    }
    setPwSaving(true)
    try {
      await authApi.changePassword(pwForm.old_password, pwForm.new_password)
      alert('密码修改成功')
      setPwModalOpen(false)
      setPwForm({ old_password: '', new_password: '', confirm: '' })
    } catch (e: unknown) {
      alert(e instanceof Error ? e.message : '操作失败')
    }
    setPwSaving(false)
  }

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/'
    return pathname.startsWith(href)
  }

  return (
    <div className="flex h-screen bg-gray-50">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-30 bg-black/50 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-gray-200 transform transition-transform lg:relative lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center h-16 px-6 border-b border-gray-200">
          <h1 className="text-lg font-bold text-gray-900">NoStack Admin</h1>
        </div>
        <nav className="p-4 space-y-1">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isActive(item.href)
                  ? 'bg-primary-50 text-primary-700'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              }`}
              onClick={() => setSidebarOpen(false)}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="flex items-center justify-between h-16 px-6 bg-white border-b border-gray-200">
          <button
            className="lg:hidden p-2 rounded-md text-gray-500 hover:bg-gray-100"
            onClick={() => setSidebarOpen(true)}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <div className="flex items-center gap-4 ml-auto">
            <span className="text-sm text-gray-600">{admin?.name || admin?.username}</span>
            <button
              onClick={() => setPwModalOpen(true)}
              className="text-sm text-gray-500 hover:text-primary-600 transition-colors"
            >
              修改密码
            </button>
            <button
              onClick={logout}
              className="text-sm text-gray-500 hover:text-red-600 transition-colors"
            >
              退出
            </button>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-6">
          {children}
        </main>
      </div>

      {/* Change Password Modal */}
      <Modal open={pwModalOpen} onClose={() => setPwModalOpen(false)} title="修改密码">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">原密码</label>
            <input type="password" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" value={pwForm.old_password} onChange={(e) => setPwForm({ ...pwForm, old_password: e.target.value })} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">新密码（至少 8 位）</label>
            <input type="password" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" value={pwForm.new_password} onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">确认新密码</label>
            <input type="password" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" value={pwForm.confirm} onChange={(e) => setPwForm({ ...pwForm, confirm: e.target.value })} />
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" onClick={() => setPwModalOpen(false)}>取消</Button>
            <Button loading={pwSaving} onClick={handleChangePassword}>确定</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
