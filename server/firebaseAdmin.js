import { initializeApp, cert } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { readFileSync } from 'fs'

// 部署到雲端時，金鑰內容放在環境變數 FIREBASE_SERVICE_ACCOUNT
// 本機開發沒有設定這個變數，就讀檔案
const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT
  ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)
  : JSON.parse(readFileSync('./firebase-service-account.json', 'utf8'))

const app = initializeApp({ credential: cert(serviceAccount) })

export const adminAuth = getAuth(app)