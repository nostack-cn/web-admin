'use client'

import { useState, useEffect, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import AdminLayout from '@/components/AdminLayout'
import AuthGuard from '@/components/AuthGuard'
import { Button, Badge, Modal } from '@/components/ui'
import { ordersApi } from '@/lib/api'

interface OrderDetail {
  id: number
  user_id: number
  order_no: string
  amount: number
  paid_amount: number
  refunded_amount: number
  status: string
  plan_name: string
  payment_method: string
  paid_at: string
  refunded_at: string
  created_at: string
  updated_at: string
  [key: string]: unknown
}

export default function OrderDetailClient() {
  return (
    <AuthGuard>
      <AdminLayout>
        <OrderDetailContent />
      </AdminLayout>
    </AuthGuard>
  )
}

function OrderDetailContent() {
  const params = useParams()
  const router = useRouter()
  const id = Number(params.id)
  const [order, setOrder] = useState<OrderDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [refundModal, setRefundModal] = useState(false)
  const [refundForm, setRefundForm] = useState({ amount: 0, refund_desc: '', cancel_sub: false })

  const fetchOrder = useCallback(async () => {
    try {
      const res = await ordersApi.get(id) as OrderDetail
      setOrder(res)
    } catch {
      router.push('/orders')
    }
    setLoading(false)
  }, [id, router])

  useEffect(() => { fetchOrder() }, [fetchOrder])

  const handleRefund = async () => {
    try {
      await ordersApi.refund(id, refundForm.amount, refundForm.refund_desc, refundForm.cancel_sub)
      setRefundModal(false)
      fetchOrder()
      alert('退款成功')
    } catch (e: unknown) { alert(e instanceof Error ? e.message : '操作失败') }
  }

  const statusVariant = (s: string) => {
    if (s === 'paid') return 'success' as const
    if (s === 'refunded') return 'warning' as const
    if (s === 'pending') return 'info' as const
    return 'default' as const
  }

  const statusLabel = (s: string) => {
    const map: Record<string, string> = { pending: '待支付', paid: '已支付', refunded: '已退款', closed: '已关闭' }
    return map[s] || s
  }

  if (loading) {
    return <div className="flex items-center justify-center py-12"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600" /></div>
  }

  if (!order) return null

  const fields: { label: string; value: string }[] = [
    { label: '订单号', value: order.order_no || '-' },
    { label: '用户 ID', value: String(order.user_id) },
    { label: '订阅计划', value: order.plan_name || '-' },
    { label: '支付方式', value: order.payment_method || '-' },
    { label: '订单金额', value: `¥${(order.amount / 100).toFixed(2)}` },
    { label: '实付金额', value: order.paid_amount ? `¥${(order.paid_amount / 100).toFixed(2)}` : '-' },
    { label: '已退金额', value: order.refunded_amount ? `¥${(order.refunded_amount / 100).toFixed(2)}` : '-' },
    { label: '支付时间', value: order.paid_at ? new Date(order.paid_at).toLocaleString('zh-CN') : '-' },
    { label: '退款时间', value: order.refunded_at ? new Date(order.refunded_at).toLocaleString('zh-CN') : '-' },
    { label: '创建时间', value: new Date(order.created_at).toLocaleString('zh-CN') },
  ]

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-900">订单详情</h2>
        <Button variant="secondary" onClick={() => router.push('/orders')}>返回</Button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-center gap-3 mb-6 pb-6 border-b border-gray-100">
          <h3 className="text-lg font-semibold text-gray-900">#{order.order_no}</h3>
          <Badge variant={statusVariant(order.status)}>{statusLabel(order.status)}</Badge>
        </div>

        <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
          {fields.map((f) => (
            <div key={f.label}>
              <dt className="text-sm font-medium text-gray-500">{f.label}</dt>
              <dd className="mt-1 text-sm text-gray-900">{f.value}</dd>
            </div>
          ))}
        </dl>

        {order.status === 'paid' && (
          <div className="mt-8 pt-6 border-t border-gray-100">
            <Button variant="danger" onClick={() => { setRefundForm({ amount: order.amount - (order.refunded_amount || 0), refund_desc: '', cancel_sub: false }); setRefundModal(true) }}>
              退款
            </Button>
          </div>
        )}
      </div>

      <Modal open={refundModal} onClose={() => setRefundModal(false)} title="订单退款">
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
            <Button variant="secondary" onClick={() => setRefundModal(false)}>取消</Button>
            <Button variant="danger" onClick={handleRefund}>确认退款</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
