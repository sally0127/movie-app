import React, { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { doc, onSnapshot } from 'firebase/firestore'
import { db } from './firebase'
import { SEAT_ROWS, createDefaultSeats, isHoldActive } from './seatUtils'

// 查詢座位：只顯示座位狀態，不能選位，沒登入也能看
export default function SeatPage() {

  const location = useLocation()
  const { cinema, movie, date, showings } = location.state || {}
  const showtimeId = `${cinema}_${movie}_${date}_${showings}`.replaceAll("/", "-")
  const [seats, setSeats] = useState(createDefaultSeats())
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    const ref = doc(db, "showtimes", showtimeId)

    // 只讀不寫：這個場次還沒人選過位時，直接用預設座位顯示
    const unsubscribe = onSnapshot(ref, (snap) => {
      setSeats(snap.exists() ? snap.data().seats : createDefaultSeats())
    })
    return () => unsubscribe()
  }, [showtimeId])

  // 已售出，或別人保留中且還沒到期，都算不可選
  const isTaken = (seat) => seat.status === "sold" || isHoldActive(seat, now)
  const availableCount = Object.values(seats).filter(seat => !isTaken(seat)).length

  return (
    <div className="seat-page">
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
              return (
                <div
                  key={seatId}
                  className={`seat ${isTaken(seat) ? "sold" : "available"}`}>
                  {seatId}
                </div>
              )
            })}
          </div>
        ))}
      </div>
      <p>剩餘座位：{availableCount}</p>
    </div>
  )
}