import express from 'express'
import { pool } from '../db.js'
import { SEAT_CODES, SOLD_AT_START, HOLD_MINUTES } from '../seatConfig.js'
import { requireAuth } from '../middleware/requireAuth.js'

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

  // 兩個請求同時建立同一個場次時，其中一個可能失敗
  // 重試時場次已經建好，INSERT IGNORE 會略過，改用 SELECT 拿到 id
  for (let attempt = 1; attempt <= 2; attempt++) {
    // transaction 裡的每一句 SQL 都要用同一條連線
    const connection = await pool.getConnection()

    try {
      await connection.beginTransaction()

      // 場次已存在時，UNIQUE (cinema, movie_id, start_time) 會擋下，IGNORE 讓它不報錯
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
      return res.json({ showtimeId })
    } catch (err) {
      await connection.rollback()
      // 最後一次也失敗，才真的回傳錯誤
      if (attempt === 2) {
        console.error(err)
        return res.status(500).json({ message: '取得場次失敗' })
      }
    } finally {
      connection.release()
    }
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

// 選位或取消選位：點自己保留中的座位是取消，其他可選的座位是保留
// 第一版在瀏覽器用 transaction 判斷；這裡改由資料庫用有條件的 UPDATE 一句完成判斷和寫入
router.post('/:id/seats/:seatCode/toggle',requireAuth, async (req, res) => {
  const showtimeId = Number(req.params.id)
  const { seatCode } = req.params
  const userId  = req.userId

  if (!Number.isInteger(showtimeId) || !userId) {
    return res.status(400).json({ message: '缺少必要資料' })
  }

  try {
    // 1. 自己保留中且未到期：取消選位，不延長保留
    const [released] = await pool.query(
      `UPDATE seats
       SET status = 'available', held_by = NULL, hold_expires_at = NULL
       WHERE showtime_id = ? AND seat_code = ?
         AND status = 'selected' AND held_by = ? AND hold_expires_at > NOW()`,
      [showtimeId, seatCode, userId]
    )
    if (released.affectedRows === 1) {
      return res.json({ action: 'released', seatCode })
    }

    // 2. 可選，或別人的保留已到期：保留給自己
    // 兩個人同時搶時，資料庫會鎖住這一列，第二個人等第一個人寫完後重新檢查條件，就不再符合
    const [held] = await pool.query(
      `UPDATE seats
       SET status = 'selected', held_by = ?, hold_expires_at = NOW() + INTERVAL ? MINUTE
       WHERE showtime_id = ? AND seat_code = ?
         AND (status = 'available' OR (status = 'selected' AND hold_expires_at <= NOW()))`,
      [userId, HOLD_MINUTES, showtimeId, seatCode]
    )
    if (held.affectedRows === 1) {
      const [[seat]] = await pool.query(
        'SELECT hold_expires_at AS holdExpiresAt FROM seats WHERE showtime_id = ? AND seat_code = ?',
        [showtimeId, seatCode]
      )
      return res.json({ action: 'held', seatCode, holdExpiresAt: seat.holdExpiresAt })
    }

    // 3. 兩個 UPDATE 都沒改到：查出原因回傳
    const [[seat]] = await pool.query(
      'SELECT status FROM seats WHERE showtime_id = ? AND seat_code = ?',
      [showtimeId, seatCode]
    )
    if (!seat) {
      return res.status(404).json({ message: '找不到這個座位' })
    }
    if (seat.status === 'sold') {
      return res.status(409).json({ message: '此座位已售出' })
    }
    return res.status(409).json({ message: '此座位保留中' })
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: '選位失敗' })
  }
})

// 快搜：查詢某部電影、某一天、幾間影城中，已建立場次的空位數
router.get('/availability', async (req, res) => {
  const { movieId, date, cinemas } = req.query

  if (!movieId || !date || !cinemas) {
    return res.status(400).json({ message: '缺少搜尋條件' })
  }

  // 前端傳來的是台灣日期，換算成這一天在 UTC 的開始和結束
  const dayStart = new Date(`${date}T00:00:00+08:00`)
  const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000)

  try {
    const [rows] = await pool.query(
      `SELECT
         showtimes.cinema AS cinema,
         showtimes.start_time AS startTime,
         SUM(
           seats.status = 'available'
           OR (seats.status = 'selected' AND seats.hold_expires_at <= NOW())
         ) AS available
       FROM showtimes
       INNER JOIN seats ON seats.showtime_id = showtimes.id
       WHERE showtimes.movie_id = ?
         AND showtimes.cinema IN (?)
         AND showtimes.start_time >= ?
         AND showtimes.start_time < ?
       GROUP BY showtimes.id`,
      [movieId, cinemas.split(','), dayStart, dayEnd]
    )

    // SUM 的結果 mysql2 會回傳成字串，轉成數字
    const showtimes = rows.map(row => ({
      ...row,
      available: Number(row.available),
    }))

    res.json({ showtimes })
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: '查詢空位失敗' })
  }
})

export default router