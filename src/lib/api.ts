const API_BASE = '/api/v1/admin'

interface ApiResponse<T = unknown> {
  code: number
  message: string
  data: T
}

interface PageData<T> {
  list: T[]
  total: number
  page: number
  page_size: number
}

class ApiError extends Error {
  code: number
  constructor(code: number, message: string) {
    super(message)
    this.code = code
  }
}

function getToken(): string | null {
  if (typeof window === 'undefined') return null
  return localStorage.getItem('access_token')
}

function setTokens(access: string, refresh: string) {
  localStorage.setItem('access_token', access)
  localStorage.setItem('refresh_token', refresh)
}

function clearTokens() {
  localStorage.removeItem('access_token')
  localStorage.removeItem('refresh_token')
}

async function refreshToken(): Promise<boolean> {
  const rt = localStorage.getItem('refresh_token')
  if (!rt) return false
  try {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: rt }),
    })
    if (!res.ok) return false
    const json: ApiResponse<{ access_token: string; refresh_token: string }> = await res.json()
    if (json.code === 0) {
      setTokens(json.data.access_token, json.data.refresh_token)
      return true
    }
    return false
  } catch {
    return false
  }
}

let isRefreshing = false
let refreshPromise: Promise<boolean> | null = null

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> || {}),
  }

  const token = getToken()
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  // 不要覆盖 multipart 的 Content-Type
  if (options.body instanceof FormData) {
    delete headers['Content-Type']
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers })

  // Token 过期尝试刷新
  if (res.status === 401 && token) {
    if (!isRefreshing) {
      isRefreshing = true
      refreshPromise = refreshToken()
    }
    const success = await refreshPromise!
    isRefreshing = false
    refreshPromise = null

    if (success) {
      // 重试原请求
      headers['Authorization'] = `Bearer ${getToken()}`
      const retryRes = await fetch(`${API_BASE}${path}`, { ...options, headers })
      const retryJson: ApiResponse<T> = await retryRes.json()
      if (retryJson.code !== 0) throw new ApiError(retryJson.code, retryJson.message)
      return retryJson.data
    } else {
      clearTokens()
      window.location.href = '/login'
      throw new ApiError(401, '登录已过期')
    }
  }

  const json: ApiResponse<T> = await res.json()
  if (json.code !== 0) throw new ApiError(json.code, json.message)
  return json.data
}

// ==================== Auth ====================

export interface LoginResult {
  access_token: string
  refresh_token: string
  expires_in: number
  token_type: string
  admin: Admin
}

export interface Admin {
  id: number
  username: string
  name: string
  email: string
  status: 'active' | 'disabled'
  role_id: number
  role?: Role
  last_login_at?: string
  last_login_ip?: string
  created_at: string
  updated_at: string
}

export interface Role {
  id: number
  code: string
  name: string
  description: string
  is_system: boolean
  permissions?: Permission[]
  created_at: string
  updated_at: string
}

export interface Permission {
  id: number
  code: string
  name: string
  group: string
}

export interface Blog {
  id: number
  title: string
  slug: string
  content: string
  summary: string
  cover_image: string
  tags: string
  status: 'draft' | 'published'
  author_id: number
  author_name: string
  published_at?: string
  view_count: number
  created_at: string
  updated_at: string
}

export interface Announcement {
  id: number
  type: 'site' | 'console'
  title: string
  content: string
  status: 'draft' | 'published'
  priority: number
  starts_at?: string
  ends_at?: string
  author_id: number
  author_name: string
  published_at?: string
  created_at: string
  updated_at: string
}

export interface OperationLog {
  id: number
  admin_id: number
  admin_name: string
  action: string
  resource: string
  detail: string
  ip: string
  result: 'success' | 'fail'
  error_msg: string
  created_at: string
}

// ==================== Auth API ====================

export const authApi = {
  login: async (username: string, password: string) => {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    })
    const json: ApiResponse<LoginResult> = await res.json()
    if (json.code !== 0) throw new ApiError(json.code, json.message)
    setTokens(json.data.access_token, json.data.refresh_token)
    return json.data
  },
  logout: async () => {
    try { await request('/auth/logout', { method: 'POST' }) } catch { /* ignore */ }
    clearTokens()
  },
  getProfile: () => request<Admin>('/profile'),
  changePassword: (old_password: string, new_password: string) =>
    request('/profile/password', { method: 'PUT', body: JSON.stringify({ old_password, new_password }) }),
}

// ==================== Admins API ====================

export const adminsApi = {
  list: (page = 1, pageSize = 20, keyword = '') =>
    request<PageData<Admin>>(`/admins?page=${page}&page_size=${pageSize}&keyword=${encodeURIComponent(keyword)}`),
  get: (id: number) => request<Admin>(`/admins/${id}`),
  create: (data: { username: string; password: string; name: string; email: string; role_id: number }) =>
    request<Admin>('/admins', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: number, data: { name?: string; email?: string; role_id?: number }) =>
    request<Admin>(`/admins/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  setStatus: (id: number, status: 'active' | 'disabled') =>
    request(`/admins/${id}/status`, { method: 'POST', body: JSON.stringify({ status }) }),
  resetPassword: (id: number, new_password: string) =>
    request(`/admins/${id}/reset-password`, { method: 'POST', body: JSON.stringify({ new_password }) }),
}

// ==================== RBAC API ====================

export const rbacApi = {
  listPermissions: () => request<Permission[]>('/permissions'),
  listRoles: () => request<Role[]>('/roles'),
  getRole: (id: number) => request<Role>(`/roles/${id}`),
  createRole: (data: { code: string; name: string; description?: string }) =>
    request<Role>('/roles', { method: 'POST', body: JSON.stringify(data) }),
  updateRole: (id: number, data: { name?: string; description?: string }) =>
    request<Role>(`/roles/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteRole: (id: number) => request(`/roles/${id}`, { method: 'DELETE' }),
  setRolePermissions: (id: number, permission_codes: string[]) =>
    request<Role>(`/roles/${id}/permissions`, { method: 'PUT', body: JSON.stringify({ permission_codes }) }),
}

// ==================== Users API ====================

export const usersApi = {
  list: (page = 1, pageSize = 20, keyword = '', status = '') =>
    request<PageData<unknown>>(`/users?page=${page}&page_size=${pageSize}&keyword=${encodeURIComponent(keyword)}&status=${status}`),
  get: (id: number) => request(`/users/${id}`),
  ban: (id: number) => request(`/users/${id}/ban`, { method: 'POST' }),
  unban: (id: number) => request(`/users/${id}/unban`, { method: 'POST' }),
  resetPassword: (id: number) => request(`/users/${id}/reset-password`, { method: 'POST' }),
}

// ==================== Orders API ====================

export const ordersApi = {
  list: (page = 1, pageSize = 20, userId?: number, status?: string) => {
    const params = new URLSearchParams({ page: String(page), page_size: String(pageSize) })
    if (userId) params.set('user_id', String(userId))
    if (status) params.set('status', status)
    return request(`/orders?${params}`)
  },
  get: (id: number) => request(`/orders/${id}`),
  refund: (id: number, amount: number, refund_desc?: string, cancel_sub?: boolean) =>
    request(`/orders/${id}/refund`, { method: 'POST', body: JSON.stringify({ amount, refund_desc, cancel_sub }) }),
  cancelSubscription: (user_id: number, reason?: string) =>
    request('/subscriptions/cancel', { method: 'POST', body: JSON.stringify({ user_id, reason }) }),
}

// ==================== Blogs API ====================

export const blogsApi = {
  list: (page = 1, pageSize = 20, status = '', keyword = '') =>
    request<PageData<Blog>>(`/blogs?page=${page}&page_size=${pageSize}&status=${status}&keyword=${encodeURIComponent(keyword)}`),
  get: (id: number) => request<Blog>(`/blogs/${id}`),
  create: (data: { title: string; content: string; summary?: string; cover_image?: string; tags?: string; status?: string }) =>
    request<Blog>('/blogs', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: number, data: { title?: string; content?: string; summary?: string; cover_image?: string; tags?: string; status?: string }) =>
    request<Blog>(`/blogs/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: number) => request(`/blogs/${id}`, { method: 'DELETE' }),
  upload: (file: File) => {
    const form = new FormData()
    form.append('file', file)
    return request<{ url: string; filename: string }>('/blogs/upload', { method: 'POST', body: form })
  },
}

// ==================== Announcements API ====================

export const announcementsApi = {
  list: (page = 1, pageSize = 20, type = '', status = '', keyword = '') =>
    request<PageData<Announcement>>(`/announcements?page=${page}&page_size=${pageSize}&type=${type}&status=${status}&keyword=${encodeURIComponent(keyword)}`),
  get: (id: number) => request<Announcement>(`/announcements/${id}`),
  create: (data: { type: string; title: string; content: string; status?: string; priority?: number; starts_at?: string; ends_at?: string }) =>
    request<Announcement>('/announcements', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: number, data: { title?: string; content?: string; status?: string; priority?: number; starts_at?: string; ends_at?: string }) =>
    request<Announcement>(`/announcements/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  delete: (id: number) => request(`/announcements/${id}`, { method: 'DELETE' }),
}

// ==================== Logs API ====================

export const logsApi = {
  list: (page = 1, pageSize = 20, adminId?: number, action?: string, result?: string) => {
    const params = new URLSearchParams({ page: String(page), page_size: String(pageSize) })
    if (adminId) params.set('admin_id', String(adminId))
    if (action) params.set('action', action)
    if (result) params.set('result', result)
    return request<PageData<OperationLog>>(`/logs?${params}`)
  },
}

export { ApiError, clearTokens }
