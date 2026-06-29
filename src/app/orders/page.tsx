'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import AdminLayout from '@/components/AdminLayout'
import AuthGuard from '@/components/AuthGuard'
import { Button, Table, Pagination, Modal, Badge } from '@/components/ui'
import { ordersApi } from '@/lib/api'

interface Order {
  id: number
  user_id: number
  order_no: string
  amount: number
  status: string
  created_at: string
  [key: string]: unknown
}

export default function OrdersPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <OrdersContent />
      </AdminLayout>
    </AuthGuard>
  )
}

function OrdersContent() {
  const [data, setData] = useState<Order[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(true)
  const [refundModal, setRefundModal] = useState<Order | null>(null)
  const [refundForm, setRefundForm] = useState({ amount: 0, refund_desc: '', cancel_sub: false })
  const [cancelModal, setCancelModal] = useState(false)
  const [cancelForm, setCancelForm] = useState({ user_id: '', reason: '' })

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const res = await ordersApi.list(page, 20, undefined, status) as { list: Order[]; total: number }
      setData(res.list || [])
      setTotal(res.total)
    } catch { /* ignore */ }
    setLoading(false)
  }, [page, status])

  useEffect(() => { fetchData() }, [fetchData])

  const handleRefund = async () => {
    if (!refundModal) return
    try {
      await ordersApi.refund(refundModal.id, refundForm.amount, refundForm.refund_desc, refundForm.cancel_sub)
      setRefundModal(null)
      fetchData()
      alert('退款成功')
    } catch (e: unknown) { alert(e instanceof Error ? e.message : '操作失败') }
  }

  const handleCancelSub = async () => {
    const uid = parseInt(cancelForm.user_id)
    if (!uid) { alert('请输入用户 ID'); return }
    try {
      await ordersApi.cancelSubscription(uid, cancelForm.reason)
      setCancelModal(false)
      alert('订阅已取消')
    } catch (e: unknown) { alert(e instanceof Error ? e.message : '操作失败') }
  }

  const statusVariant = (s: string) => {
    if (s === 'paid') return 'success'
    if (s === 'refunded') return 'warning'
    if (s === 'pending') return 'info'
    return 'default'
  }

  const columns = [
    { key: 'id', title: 'ID' },
    { key: 'order_no', title: '订单号' },
    { key: 'user_id', title: '用户ID' },
    { key: 'amount', title: '金额', render: (r: Order) => `¥${(r.amount / 100).toFixed(2)}` },
    { key: 'status', title: '状态', render: (r: Order) => <Badge variant={statusVariant(r.status)}>{r.status}</Badge> },
    { key: 'created_at', title: '创建时间', render: (r: Order) => new Date(r.created_at).toLocaleString('zh-CN') },
    { key: 'actions', title: '操作', render: (r: Order) => (
      <div className="flex gap-2">
        <Link href={`/orders/${r.id}`} className="text-primary-600 hover:underline text-xs">详情</Link>
        {r.status === 'paid' && (
          <button className="text-red-600 hover:underline text-xs" onClick={() => { setRefundModal(r); setRefundForm({ amount: r.amount, refund_desc: '', cancel_sub: false }) }}>
            退款
          </button>
        )}
      </div>
    )},
  ]

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">订单管理</h2>
        <Button variant="secondary" onClick={() => setCancelModal(true)}>取消订阅</Button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="mb-4">
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1) }} className="px-3 py-2 border border-gray-300 rounded-lg text-sm">
            <option value="">全部状态</option>
            <option value="pending">待支付</option>
            <option value="paid">已支付</option>
            <option value="refunded">已退款</option>
          </select>
        </div>
        <Table columns={columns} data={data} loading={loading} />
        <Pagination page={page} pageSize={20} total={total} onChange={setPage} />
      </div>

      {/* Refund Modal */}
      <Modal open={refundModal !== null} onClose={() => setRefundModal(null)} title="订单退款">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">退款金额（分）</label>
            <input type="number" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" value={refundForm.amount} onChange={(e) => setRefundForm({ ...refundForm, amount: parseInt(e.target.value) || 0 })} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">退款原因</label>
            <input className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" value={refundForm.refund_desc} onChange={(e) => setRefundForm({ ...refundForm, refund_desc: e.target.value })} />
          </div>
          <label className="flex items-center gap-2 text-sm text-gray-600">
            <input type="checkbox" checked={refundForm.cancel_sub} onChange={(e) => setRefundForm({ ...refundForm, cancel_sub: e.target.checked })} className="rounded border-gray-300 text-primary-600" />
            同时取消用户订阅
          </label>
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" onClick={() => setRefundModal(null)}>取消</Button>
            <Button variant="danger" onClick={handleRefund}>确认退款</Button>
          </div>
        </div>
      </Modal>

      {/* Cancel Subscription Modal */}
      <Modal open={cancelModal} onClose={() => setCancelModal(false)} title="取消用户订阅">
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">用户 ID</label>
            <input type="number" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" value={cancelForm.user_id} onChange={(e) => setCancelForm({ ...cancelForm, user_id: e.target.value })} />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">原因</label>
            <input className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" value={cancelForm.reason} onChange={(e) => setCancelForm({ ...cancelForm, reason: e.target.value })} />
          </div>
          <div className="flex justify-end gap-3 pt-4">
            <Button variant="secondary" onClick={() => setCancelModal(false)}>取消</Button>
            <Button variant="danger" onClick={handleCancelSub}>确认取消订阅</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
