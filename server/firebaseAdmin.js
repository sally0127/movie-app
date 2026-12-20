import { initializeApp, cert } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { readFileSync } from 'fs'

// 讀取服務帳戶金鑰，讓後端能驗證前端送來的 ID token
// 這個檔案不能進版控，部署時改用環境變數提供
const serviceAccount = JSON.parse(readFileSync('./firebase-service-account.json', 'utf8'))

const app = initializeApp({ credential: cert(serviceAccount) })

export const adminAuth = getAuth(app)