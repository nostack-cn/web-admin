import OrderDetailClient from './client'

export function generateStaticParams() {
  return [{ id: '0' }]
}

export default function OrderDetailPage() {
  return <OrderDetailClient />
}
