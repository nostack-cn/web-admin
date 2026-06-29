// This file is intentionally empty - blog editing uses /blogs/[id] route
// Kept to avoid build issues with empty directories
import { redirect } from 'next/navigation'

export default function EditRedirect() {
  redirect('/blogs/new')
}
