export const API_BASE =
  import.meta.env.VITE_API_BASE ?? (import.meta.env.DEV ? 'http://localhost:7777' : '')

const TOKEN_KEY = 'auth_token'

export function getToken() {
  const current = sessionStorage.getItem(TOKEN_KEY)
  if (current) return current

  const legacy = localStorage.getItem(TOKEN_KEY)
  if (legacy) {
    sessionStorage.setItem(TOKEN_KEY, legacy)
    localStorage.removeItem(TOKEN_KEY)
  }
  return legacy
}

export function setToken(token) {
  sessionStorage.setItem(TOKEN_KEY, token)
  localStorage.removeItem(TOKEN_KEY)
}

export function clearToken() {
  sessionStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(TOKEN_KEY)
}

async function request(path, options = {}) {
  const { headers = {}, ...rest } = options
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...headers },
    ...rest,
  })
  const text = await res.text()
  if (!res.ok) {
    let message = text || `Xato (${res.status})`
    if (res.status === 401) {
      if (message.includes('jwt expired')) {
        message = 'Sessiya muddati tugadi. Qaytadan kiring.'
      }
      window.dispatchEvent(new Event('auth:unauthorized'))
    }
    const err = new Error(message)
    err.status = res.status
    throw err
  }
  return text
}

async function requestJson(path, options) {
  const text = await request(path, options)
  return text ? JSON.parse(text) : {}
}

const auth = (token) => ({ Authorization: `Bearer ${token}` })

export async function fetchHealth() {
  await request('/health')
  return true
}

export async function signup(data) {
  return request('/signup', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function login(data) {
  return requestJson('/login', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export async function googleLogin(accessToken) {
  return requestJson('/auth/google', {
    method: 'POST',
    body: JSON.stringify({ access_token: accessToken }),
  })
}

export async function startTelegramLogin() {
  return requestJson('/auth/telegram/start', { method: 'POST' })
}

export async function getTelegramLoginStatus(challengeId) {
  return requestJson('/auth/telegram/status', {
    method: 'POST',
    body: JSON.stringify({ challengeId }),
  })
}

export async function cancelTelegramLogin(challengeId) {
  return requestJson('/auth/telegram/cancel', {
    method: 'POST',
    body: JSON.stringify({ challengeId }),
  })
}

export async function refreshAuthToken(token) {
  const data = await requestJson('/auth/refresh', {
    method: 'POST',
    headers: auth(token),
    body: JSON.stringify({}),
  })
  return data.token
}

export async function fetchProfile(token) {
  return requestJson('/profile', { headers: auth(token) })
}

export async function updateProfile(token, data) {
  const res = await requestJson('/profile', {
    method: 'PATCH',
    headers: auth(token),
    body: JSON.stringify(data),
  })
  return res.user
}

export async function fetchFollowRequests(token, userId) {
  const data = await requestJson(`/follow-request/${userId}`, { headers: auth(token) })
  return data.followRequests ?? []
}

export async function sendFollowRequest(token, to) {
  const data = await requestJson('/follow-request', {
    method: 'POST',
    headers: auth(token),
    body: JSON.stringify({ to }),
  })
  return data.followRequest
}

export async function updateFollowRequest(token, id, status) {
  const data = await requestJson(`/follow-request/${id}`, {
    method: 'PATCH',
    headers: auth(token),
    body: JSON.stringify({ status }),
  })
  return data.followRequest
}

export async function fetchUsers(token) {
  const data = await requestJson('/users', { headers: auth(token) })
  return data.users ?? []
}

export async function fetchMessages(token, userId) {
  const data = await requestJson(`/messages/${userId}`, { headers: auth(token) })
  return data.messages ?? []
}

export async function sendMessage(token, { to, text }) {
  const data = await requestJson('/messages', {
    method: 'POST',
    headers: auth(token),
    body: JSON.stringify({ to, text }),
  })
  return data.message
}

export async function setTypingStatus(token, userId, isTyping) {
  await request(`/typing/${userId}`, {
    method: 'POST',
    headers: auth(token),
    body: JSON.stringify({ isTyping }),
  })
}

export async function fetchTypingUsers(token, userId) {
  const data = await requestJson(`/typing/${userId}`, { headers: auth(token) })
  return data.users ?? []
}

export async function deleteMessage(token, messageId, scope) {
  return requestJson(`/messages/${messageId}`, {
    method: 'DELETE',
    headers: auth(token),
    body: JSON.stringify({ scope }),
  })
}

export async function blockUser(token, userId) {
  return requestJson(`/users/${userId}/block`, {
    method: 'POST',
    headers: auth(token),
    body: JSON.stringify({}),
  })
}

export async function unblockUser(token, userId) {
  return requestJson(`/users/${userId}/block`, {
    method: 'DELETE',
    headers: auth(token),
  })
}

export async function fetchConversations(token) {
  const data = await requestJson('/conversations', { headers: auth(token) })
  return data.conversations ?? []
}

export async function fetchConversationMessages(token, id) {
  const data = await requestJson(`/conversations/${id}/messages`, { headers: auth(token) })
  return data.messages ?? []
}

export async function sendConversationMessage(token, id, text) {
  const data = await requestJson(`/conversations/${id}/messages`, {
    method: 'POST',
    headers: auth(token),
    body: JSON.stringify({ text }),
  })
  return data.message
}

export async function createConversation(token, { name, type, memberIds }) {
  const data = await requestJson('/conversations', {
    method: 'POST',
    headers: auth(token),
    body: JSON.stringify({ name, type, memberIds }),
  })
  return data.conversation
}

export async function addConversationMembers(token, id, memberIds) {
  const data = await requestJson(`/conversations/${id}/members`, {
    method: 'POST',
    headers: auth(token),
    body: JSON.stringify({ memberIds }),
  })
  return data.conversation
}

export async function removeConversationMember(token, id, userId) {
  const data = await requestJson(`/conversations/${id}/members/${userId}`, {
    method: 'DELETE',
    headers: auth(token),
  })
  return data.conversation
}

export async function fetchLoginHistory(token) {
  const data = await requestJson('/login-history', { headers: auth(token) })
  return data.logins ?? []
}

export async function fetchAdminStats(token) {
  return requestJson('/admin/stats', { headers: auth(token) })
}

export async function fetchAdminUsers(token, search = '') {
  const query = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : ''
  const data = await requestJson(`/admin/users${query}`, { headers: auth(token) })
  return data.users ?? []
}

export async function blockAdminUser(token, userId) {
  return requestJson(`/admin/users/${userId}/block`, {
    method: 'POST',
    headers: auth(token),
    body: JSON.stringify({}),
  })
}

export async function unblockAdminUser(token, userId) {
  return requestJson(`/admin/users/${userId}/block`, {
    method: 'DELETE',
    headers: auth(token),
  })
}
