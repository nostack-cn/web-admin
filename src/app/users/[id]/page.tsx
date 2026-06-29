import UserDetailClient from './client'

export function generateStaticParams() {
  return [{ id: '0' }]
}

export default function UserDetailPage() {
  return <UserDetailClient />
}
