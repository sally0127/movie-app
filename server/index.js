import express from 'express'
import cors from 'cors'
import 'dotenv/config'
import { pool } from './db.js'
import showtimesRouter from './routes/showtimes.js'
import ordersRouter from './routes/orders.js'

const app = express()

// CLIENT_ORIGIN 可以放多個網址，用逗號隔開，例如正式網址和預覽網址
// cors 的 origin 可以接受陣列，陣列裡的網址都允許呼叫 API
app.use(cors({ origin: process.env.CLIENT_ORIGIN.split(',') }))
app.use(express.json())
app.use('/api/showtimes', showtimesRouter)
app.use('/api/orders', ordersRouter)

// 確認伺服器和資料庫都正常
app.get('/api/health', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT NOW() AS now')
    res.json({ server: 'ok', database: 'ok', now: rows[0].now })
  } catch (err) {
    console.error(err)
    res.status(500).json({ server: 'ok', database: 'error', message: err.message })
  }
})

const PORT = process.env.PORT || 3000
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`)
})