import { getAuth } from 'firebase/auth'
import { app } from './firebase'

// 後端網址放在 .env，部署後只要改 .env，不用改程式
const API_URL = import.meta.env.VITE_API_URL

export async function apiFetch(path, options = {}) {
  const user = getAuth(app).currentUser

  const headers = { 'Content-Type': 'application/json' }

  // 有登入才帶 token；查詢座位不用登入也能看
  if (user) {
    const token = await user.getIdToken()
    headers.Authorization = `Bearer ${token}`
  }

  const res = await fetch(`${API_URL}${path}`, { ...options, headers })
  const data = await res.json()

  // 狀態碼不是 2xx：把後端的 message 丟出去
  if (!res.ok) {
    throw new Error(data.message)
  }

  return data
}