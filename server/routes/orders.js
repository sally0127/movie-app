import express from 'express'
import { pool } from '../db.js'
import { requireAuth } from '../middleware/requireAuth.js'

const router = express.Router()

router.post('/',requireAuth, async (req, res) => {
  const { showtimeId, seatCodes, paymentMethod } = req.body
  const userId = req.userId

  if(!showtimeId || !seatCodes || !paymentMethod ) {
    return res.status(400).json({ message: '缺少必要資料' })
  }

  if (!Array.isArray(seatCodes) || seatCodes.length === 0){
    return res.status(400).json({ message: '請至少選一個座位' })
  }

  const connection = await pool.getConnection()
  try {
    await connection.beginTransaction()
    
    // 這裡要鎖住座位，避免同一個座位被兩個人同時購買
    const [seats] = await connection.query(
      'SELECT id,seat_code,status,held_by,hold_expires_at > NOW() AS active FROM seats WHERE showtime_id = ? AND seat_code IN (?) FOR UPDATE',
      [showtimeId, seatCodes]
    )
    //檢查座位能不能付款
    const allFound = seats.length === seatCodes.length
    const allMine = seats.every(seat => seat.status === "selected" && seat.held_by === userId && seat.active === 1)
    if (!allFound || !allMine) {
      await connection.rollback()
      return res.status(409).json({ message: '座位的保留已到期或已被他人選走，請重新選位' })
    }

    //把座位改成已售出，held_by留著紀錄是誰買的
    const seatIds = seats.map(seat => seat.id)
    await connection.query(
      "UPDATE seats SET status = 'sold',hold_expires_at = NULL WHERE id IN (?)",
      [seatIds]
    )

    //建立訂單
    const [orderResult] = await connection.query(
      "INSERT INTO orders(user_id,showtime_id,payment_method) VALUES (?,?,?)", [userId, showtimeId, paymentMethod]
    )
    const orderId = orderResult.insertId

    //記錄這張訂單買了哪些座位
    const orderSeatRows = seatIds.map(seatId =>[orderId,seatId])
    await connection.query(
      "INSERT INTO order_seats (order_id, seat_id) VALUES ?",
      [orderSeatRows]
    )

    await connection.commit()
    res.json({ orderId })
  } catch (error) {
    await connection.rollback()
    console.error(error)
    res.status(500).json({ message: '付款失敗' })
  } finally {
    connection.release()
  }

})



export default router