import mysql from 'mysql2/promise'
import 'dotenv/config'

// 用 pool 而不是單一連線：同時有多個請求時，各自拿一條連線，不會互相等待
export const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  timezone: 'Z',
  // 只在本機開發時允許：MySQL 和後端在同一台電腦，不會經過外部網路
  // 部署到雲端時不設定這個變數，改用 TLS 加密連線
  allowPublicKeyRetrieval: process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL === 'true',
  // 連雲端資料庫時用 TLS 加密；本機 MySQL 不用
  ssl: process.env.DB_SSL === 'true' ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined,
})

// 每條連線建立時，把 MySQL 的時區設成 UTC，跟 mysql2 的設定一致
// 不然 NOW() 會回傳台灣時間，卻被當成 UTC，差 8 小時
pool.on('connection', (connection) => {
  connection.query("SET time_zone = '+00:00'")
})

