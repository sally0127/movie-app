import React, { useState, useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { doc, onSnapshot, runTransaction, Timestamp } from "firebase/firestore"
import { db } from './firebase'
import { useAuth } from './AuthContext'
import { isHoldActive, HOLD_MINUTES,SEAT_ROWS,createDefaultSeats } from './seatUtils'
import { apiFetch } from './api'

export default function BookingSeatPage() {

  const location = useLocation()
  const navigate = useNavigate()
  const { currentUser } = useAuth()
  const { cinema, movie, date, showings, paymentMethod, movieId } = location.state || {}
  const [showtimeId,setShowtimeId] = useState(null)
  const [seats, setSeats] = useState({})
  const [serverOffset, setServerOffset] = useState(0)
  const [now, setNow] = useState(Date.now())
  // 記住這台裝置上一刻保留的座位
  const mineRef = useRef([])
  
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    apiFetch('/api/showtimes', {
      method: 'POST',
      body: JSON.stringify({
        cinema,
        movieId,
        movieTitle: movie,
        startTime: `${date}T${showings}:00+08:00`,
      }),
    })
      .then(data => {
        console.log('場次編號', data)
        setShowtimeId(data.showtimeId)
      })
      .catch(err => alert(err.message))
  }, [cinema, movieId, movie, date, showings])

  useEffect(() => {
    // 還沒拿到場次編號就先不讀
    if (!showtimeId) return

    const loadSeats = () => {
      apiFetch(`/api/showtimes/${showtimeId}/seats`)
        .then(data => {
          // 陣列轉成物件：{ A1: {...}, A2: {...} }
          const seatMap = {}
          data.seats.forEach(seat => {
            seatMap[seat.seatCode] = seat
          })
          setSeats(seatMap)
          // 伺服器時間和電腦時間差多少，第 7 步倒數會用到
          setServerOffset(new Date(data.now).getTime() - Date.now())
        })
        .catch(err => console.error('讀取座位失敗：', err))
    }

    loadSeats()
    const timer = setInterval(loadSeats, 3000)
    return () => clearInterval(timer)
  }, [showtimeId])

  useEffect(() => {
    const uid = currentUser?.uid
    if (!uid) return

    // 上一刻是我保留的座位，現在變成我買的 → 我在另一台裝置付款了
    const paidByMe = mineRef.current.filter(
      id => seats[id]?.status === "sold" && seats[id]?.heldBy === uid
    )
    if (paidByMe.length > 0) {
      navigate("/order-summary", {
        state: { cinema, movie, date, showings, paymentMethod, seats: paidByMe, showtimeId, alreadyPaid: true }
      })
      return
    }

    mineRef.current = Object.entries(seats)
      .filter(([id, seat]) => seat.status === 'selected' && seat.heldBy === uid)
      .map(([id]) => id)
  }, [seats])

  const handleSeatClick = async (seatId) => {
    if (!currentUser) {
      alert("請先登入")
      navigate("/login")
      return
    }

    try {
      const data = await apiFetch(
        `/api/showtimes/${showtimeId}/seats/${seatId}/toggle`,
        { method: 'POST' }
      )

      // 不等下一次 polling，用後端的回應馬上更新這個座位
      setSeats(prev => ({
        ...prev,
        [seatId]: data.action === 'held'
          ? { ...prev[seatId], status: 'selected', heldBy: currentUser.uid, holdExpiresAt: data.holdExpiresAt }
          : { ...prev[seatId], status: 'available', heldBy: null, holdExpiresAt: null },
      }))
    } catch (err) {
      alert(err.message)
    }
  }

  const selectedSeats = Object.entries(seats)
    .filter(([id, seat]) => seat.status === 'selected' && seat.heldBy === currentUser?.uid)
    .map(([id]) => id)

  const myExpiry = Math.min(
    ...selectedSeats.map(id => new Date(seats[id].holdExpiresAt).getTime())
  )
  // 用伺服器時間計算，使用者改電腦時間也沒用
  const serverNow = now + serverOffset
  const secondsLeft = selectedSeats.length > 0 ? Math.max(0, Math.floor((myExpiry - serverNow) / 1000)) : 0
  const countdown = `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, "0")}`

  const handleConfirmBooking = async () => {
    if (selectedSeats.length === 0) {
      alert("請至少選擇一個座位")
      return
    }
    // 付款在訂單頁用 transaction 處理
    navigate("/order-summary", {
      state: { cinema, movie, date, showings, paymentMethod, seats: selectedSeats, showtimeId, holdExpiresAt: myExpiry }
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
              const isMine = seat.status === 'selected' && seat.heldBy === currentUser?.uid
              const isOthers = seat.status === 'selected' && seat.heldBy !== currentUser?.uid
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