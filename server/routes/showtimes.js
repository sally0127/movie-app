import express from 'express'
import { pool } from '../db.js'
import { SEAT_CODES, SOLD_AT_START } from '../seatConfig.js'

const router = express.Router()

// 取得場次，找不到就建立（連同 25 個座位）
// 用 POST 是因為這支 API 可能會新增資料，GET 只能讀取
router.post('/', async (req, res) => {
  const { cinema, movieId, movieTitle, startTime } = req.body

  if (!cinema || !movieId || !movieTitle || !startTime) {
    return res.status(400).json({ message: '缺少必要欄位' })
  }

  const start = new Date(startTime)
  if (Number.isNaN(start.getTime())) {
    return res.status(400).json({ message: '開場時間格式錯誤' })
  }

  // transaction 裡的每一句 SQL 都要用同一條連線
  const connection = await pool.getConnection()

  try {
    await connection.beginTransaction()

    // 場次已存在時，UNIQUE (cinema, movie_id, start_time) 會擋下，IGNORE 讓它不報錯
    // 兩個人同時進入同一個新場次，也只會建立一筆
    const [result] = await connection.query(
      'INSERT IGNORE INTO showtimes (cinema, movie_id, movie_title, start_time) VALUES (?, ?, ?, ?)',
      [cinema, movieId, movieTitle, start]
    )

    let showtimeId

    if (result.affectedRows === 1) {
      // 新建立的場次：一起建立座位，和場次在同一個 transaction，不會出現沒有座位的場次
      showtimeId = result.insertId
      const seatRows = SEAT_CODES.map(code => [
        showtimeId,
        code,
        SOLD_AT_START.includes(code) ? 'sold' : 'available',
      ])
      await connection.query(
        'INSERT INTO seats (showtime_id, seat_code, status) VALUES ?',
        [seatRows]
      )
    } else {
      const [rows] = await connection.query(
        'SELECT id FROM showtimes WHERE cinema = ? AND movie_id = ? AND start_time = ?',
        [cinema, movieId, start]
      )
      showtimeId = rows[0].id
    }

    await connection.commit()
    res.json({ showtimeId })
  } catch (err) {
    await connection.rollback()
    console.error(err)
    res.status(500).json({ message: '取得場次失敗' })
  } finally {
    connection.release()
  }
})

// 查詢場次的座位
router.get('/:id/seats', async (req, res) => {
  const showtimeId = Number(req.params.id)
  if (!Number.isInteger(showtimeId)) {
    return res.status(400).json({ message: '場次編號錯誤' })
  }

  try {
    // 回傳伺服器時間，前端用它計算倒數，不受使用者電腦時間影響
    const [[{ now }]] = await pool.query('SELECT NOW() AS now')

    // 保留已過期的座位直接當成可選回傳（lazy expiry，不另外寫入釋放）
    // heldBy 只在保留中或已售出時回傳，前端用它判斷是不是自己的座位
    const [seats] = await pool.query(
      `SELECT
         seat_code AS seatCode,
         CASE
           WHEN status = 'selected' AND hold_expires_at <= NOW() THEN 'available'
           ELSE status
         END AS status,
         CASE
           WHEN status = 'selected' AND hold_expires_at > NOW() THEN held_by
           WHEN status = 'sold' THEN held_by
           ELSE NULL
         END AS heldBy,
         CASE
           WHEN status = 'selected' AND hold_expires_at > NOW() THEN hold_expires_at
           ELSE NULL
         END AS holdExpiresAt
       FROM seats
       WHERE showtime_id = ?
       ORDER BY id`,
      [showtimeId]
    )

    if (seats.length === 0) {
      return res.status(404).json({ message: '找不到這個場次' })
    }

    res.json({ now, seats })
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: '查詢座位失敗' })
  }
})

export default router
