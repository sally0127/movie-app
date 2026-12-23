import React, { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { SEAT_ROWS } from './seatUtils'
import { apiFetch } from './api'

export default function SeatPage() {

  const location = useLocation()
  const { cinema, movie, date, showings, movieId } = location.state || {}
  const [seats, setSeats] = useState({})

  useEffect(() => {
    let timer
    let left = false //一開始還沒離開

    // 先跟後端拿場次編號，再讀座位，每 3 秒更新一次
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
        if(left) return //已經離開這頁，就不要啟動計時器
        const loadSeats = () => {
          apiFetch(`/api/showtimes/${data.showtimeId}/seats`)
            .then(result => {
              const seatMap = {}
              result.seats.forEach(seat => {
                seatMap[seat.seatCode] = seat
              })
              setSeats(seatMap)
            })
        }
        loadSeats()
        timer = setInterval(loadSeats, 3000)
      })
      .catch(err => console.error('讀取座位失敗：', err))

    return () => {
      left = true //離開時標記，避免 setInterval 還在跑
      clearInterval(timer)
    }
  }, [cinema, movieId, movie, date, showings])

  // 已售出，或別人保留中且還沒到期，都算不可選
  const isTaken = (seat) => seat.status !== 'available'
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