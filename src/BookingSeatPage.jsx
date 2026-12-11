import React, { useState, useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { doc, onSnapshot, runTransaction, Timestamp } from "firebase/firestore"
import { db } from './firebase'
import { useAuth } from './AuthContext'
import { isHoldActive, HOLD_MINUTES } from './seatUtils'


const SEAT_ROWS = [
  ["A1", "A2", "A3", "A4", "A5"],
  ["B1", "B2", "B3", "B4", "B5"],
  ["C1", "C2", "C3", "C4", "C5"],
  ["D1", "D2", "D3", "D4", "D5"],
  ["E1", "E2", "E3", "E4", "E5"],
]
const SOLD_AT_START = ["A3", "B2", "B4", "C3", "D3", "E3"]

function createDefaultSeats() {
  const seats = {}
  SEAT_ROWS.flat().forEach(id => {
    seats[id] = {
      status: SOLD_AT_START.includes(id) ? "sold" : "available",
      selectedBy: null,
      holdExpiresAt: null,
    }
  })
  return seats
}


export default function BookingSeatPage() {

  const location = useLocation()
  const navigate = useNavigate()
  const { currentUser } = useAuth()
  const { cinema, movie, date, showings, paymentMethod } = location.state || {}
  const showtimeId = `${cinema}_${movie}_${date}_${showings}`.replaceAll("/", "-")
  const [seats, setSeats] = useState({})
  const [now, setNow] = useState(Date.now())
  // 記住這台裝置上一刻保留的座位
  const mineRef = useRef([])
  
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    const ref = doc(db, "showtimes", showtimeId)

    // 只有登入的人才建立座位資料，沒登入時規則會擋下寫入
    if (currentUser) {
      runTransaction(db, async (tx) => {
        const snap = await tx.get(ref)
        if (!snap.exists()) tx.set(ref, { seats: createDefaultSeats() })
      }).catch(err => console.error("建立座位資料失敗：", err))
    }

    // 還沒有文件時，先用預設座位顯示
    const unsubscribe = onSnapshot(ref, (snap) => {
      setSeats(snap.exists() ? snap.data().seats : createDefaultSeats())
    })

    // 元件卸載時取消監聽，避免記憶體洩漏
    return () => unsubscribe()
  }, [showtimeId, currentUser])
  useEffect(() => {
    const uid = currentUser?.uid
    if (!uid) return

    // 上一刻是我保留的座位，現在變成我買的 → 我在另一台裝置付款了
    const paidByMe = mineRef.current.filter(
      id => seats[id]?.status === "sold" && seats[id]?.selectedBy === uid
    )
    if (paidByMe.length > 0) {
      navigate("/order-summary", {
        state: { cinema, movie, date, showings, paymentMethod, seats: paidByMe, showtimeId, alreadyPaid: true }
      })
      return
    }

    mineRef.current = Object.entries(seats)
      .filter(([id, seat]) => isHoldActive(seat, Date.now()) && seat.selectedBy === uid)
      .map(([id]) => id)
  }, [seats])

  const handleSeatClick = async (seatId) => {
    if (!currentUser) {
      alert("請先登入")
      navigate("/login")
      return
    }

    const ref = doc(db, "showtimes", showtimeId)
    try {
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(ref)
        const seat = snap.data().seats[seatId]
        const now = Date.now()
        const isHeld = isHoldActive(seat, now)

        if (seat.status === "sold") throw new Error("此座位已售出")
        if (isHeld && seat.selectedBy !== currentUser.uid) throw new Error("此座位保留中")

        // 自己保留中再點一次：取消選位，不會延長保留時間
        if (isHeld && seat.selectedBy === currentUser.uid) {
          tx.update(ref, {
            [`seats.${seatId}.status`]: "available",
            [`seats.${seatId}.selectedBy`]: null,
            [`seats.${seatId}.holdExpiresAt`]: null,
          })
          return
        }

        // 可選，或別人的保留已到期：改由自己保留
        tx.update(ref, {
          [`seats.${seatId}.status`]: "selected",
          [`seats.${seatId}.selectedBy`]: currentUser.uid,
          [`seats.${seatId}.holdExpiresAt`]: Timestamp.fromMillis(now + HOLD_MINUTES * 60 * 1000),
        })
      })
    } catch (err) {
      alert(err.message)
    }
  }

  const selectedSeats = Object.entries(seats)
    .filter(([id, seat]) => isHoldActive(seat, now) && seat.selectedBy === currentUser?.uid)
    .map(([id]) => id)

  const myExpiry = Math.min(
    ...selectedSeats.map(id => seats[id].holdExpiresAt.toMillis())
  )
  const secondsLeft = selectedSeats.length > 0 ? Math.max(0, Math.floor((myExpiry - now) / 1000)) : 0
  const countdown = `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, "0")}`

  const handleConfirmBooking = async () => {
    if (selectedSeats.length === 0) {
      alert("請至少選擇一個座位")
      return
    }
    // 付款在訂單頁用 transaction 處理
    navigate("/order-summary", {
      state: { cinema, movie, date, showings, paymentMethod, seats: selectedSeats,showtimeId }
    })
  }


  return (
    <div className="booking-seat-page">
      <h1>{cinema}</h1>
      <p>{movie}</p>
      <p>{date}</p>
      <p>{showings}</p>
      <div className="seat-container">
        {SEAT_ROWS.map((row, rowIndex) => (
          <div key={rowIndex} className="seat-row">
            {row.map(seatId => {
              const seat = seats[seatId]
              if (!seat) return null
              const held = isHoldActive(seat, now)
              const isMine = held && seat.selectedBy === currentUser?.uid
              const isOthers = held && seat.selectedBy !== currentUser?.uid
              const cssClass = seat.status === "sold" || isOthers ? "sold" : isMine ? "selected" : "available"
              return (
                <div
                  key={seatId}
                  className={`seat ${cssClass}`}
                  onClick={() => handleSeatClick(seatId)}>
                  {seatId}
                </div>
              )
            })}
          </div>
        ))}
      </div>

      <div className="selected-info">
        <p>已選座位:{selectedSeats.length > 0 ? selectedSeats.join(", ") : "尚未選擇"}</p>
        <p>已選數量:{selectedSeats.length}</p>
        {selectedSeats.length > 0 && <p>保留剩餘時間：{countdown}</p>}
      </div>

      <button
        className="confirm-button"
        disabled={selectedSeats.length === 0}
        onClick={handleConfirmBooking}
      >確認訂票</button>

    </div>
  )
}