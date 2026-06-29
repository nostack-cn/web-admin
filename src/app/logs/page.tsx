'use client'

import { useState, useEffect, useCallback } from 'react'
import AdminLayout from '@/components/AdminLayout'
import AuthGuard from '@/components/AuthGuard'
import { Table, Pagination, Badge } from '@/components/ui'
import { logsApi, OperationLog } from '@/lib/api'

export default function LogsPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <LogsContent />
      </AdminLayout>
    </AuthGuard>
  )
}

function LogsContent() {
  const [data, setData] = useState<OperationLog[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [action, setAction] = useState('')
  const [result, setResult] = useState('')
  const [loading, setLoading] = useState(true)

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const res = await logsApi.list(page, 20, undefined, action || undefined, result || undefined)
      setData(res.list || [])
      setTotal(res.total)
    } catch { /* ignore */ }
    setLoading(false)
  }, [page, action, result])

  useEffect(() => { fetchData() }, [fetchData])

  const columns = [
    { key: 'id', title: 'ID' },
    { key: 'admin_name', title: '操作人' },
    { key: 'action', title: '操作' },
    { key: 'resource', title: '资源' },
    { key: 'result', title: '结果', render: (r: OperationLog) => (
      <Badge variant={r.result === 'success' ? 'success' : 'danger'}>
        {r.result === 'success' ? '成功' : '失败'}
      </Badge>
    )},
    { key: 'ip', title: 'IP' },
    { key: 'created_at', title: '时间', render: (r: OperationLog) => new Date(r.created_at).toLocaleString('zh-CN') },
    { key: 'detail', title: '详情', render: (r: OperationLog) => (
      <span className="text-xs text-gray-500 truncate block max-w-[200px]" title={r.detail || r.error_msg}>
        {r.error_msg || r.detail || '-'}
      </span>
    )},
  ]

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-6">操作日志</h2>
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="flex gap-3 mb-4">
          <input type="text" placeholder="操作类型 (如 blog.create)" value={action} onChange={(e) => { setAction(e.target.value); setPage(1) }} className="px-3 py-2 border border-gray-300 rounded-lg text-sm w-48" />
          <select value={result} onChange={(e) => { setResult(e.target.value); setPage(1) }} className="px-3 py-2 border border-gray-300 rounded-lg text-sm">
            <option value="">全部结果</option>
            <option value="success">成功</option>
            <option value="fail">失败</option>
          </select>
        </div>
        <Table columns={columns} data={data} loading={loading} />
        <Pagination page={page} pageSize={20} total={total} onChange={setPage} />
      </div>
    </div>
  )
}
