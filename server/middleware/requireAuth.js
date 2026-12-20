import { adminAuth } from '../firebaseAdmin.js'

// 檢查請求有沒有帶有效的 ID token，有的話把 uid 放進 req.userId
export async function requireAuth(req, res, next) {
  // 前端會這樣送：Authorization: Bearer <token>
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null

  if (!token) {
    return res.status(401).json({ message: '請先登入' })
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token)
    req.userId = decoded.uid
    next()
  } catch (error) {
    return res.status(401).json({ message: '登入已過期，請重新登入' })
  }
}