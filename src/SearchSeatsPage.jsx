import React, { useState, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { doc, getDoc } from 'firebase/firestore'
import { db } from './firebase'
import { SHOWINGS, cinemasInCity } from './scheduleData'
import { createDefaultSeats, isHoldActive } from './seatUtils'

// 空位數：已售出，或別人保留中且還沒到期的座位都不算
function countAvailable(seats, now) {
  return Object.values(seats)
    .filter(seat => seat.status !== "sold" && !isHoldActive(seat, now))
    .length
}

export default function SearchSeatsPage() {

  const location = useLocation()
  const navigate = useNavigate()
  const { city, movie, date, people, starttime, endtime } = location.state || {}
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!city || !movie || !date) {
      setLoading(false)
      return
    }

    // 1. 找出這個地區的影城，以及時段內的場次
    const cinemas = cinemasInCity(city)
    const showingsInRange = SHOWINGS.filter(t => t >= starttime && t <= endtime)
    const candidates = cinemas.flatMap(cinema =>
      showingsInRange.map(showing => ({ cinema, showing }))
    )

    // 2. 逐一讀取每個場次的座位，算出空位數
    const now = Date.now()
    Promise.all(candidates.map(async ({ cinema, showing }) => {
      const showtimeId = `${cinema}_${movie}_${date}_${showing}`.replaceAll("/", "-")
      const snap = await getDoc(doc(db, "showtimes", showtimeId))
      // 還沒有文件的場次代表沒人選過位，用預設座位計算
      const seats = snap.exists() ? snap.data().seats : createDefaultSeats()
      return { cinema, showing, available: countAvailable(seats, now) }
    }))
      .then(list => {
        // 3. 只留下空位數不少於人數的場次
        setResults(list.filter(r => r.available >= people))
      })
      .catch(err => console.error("搜尋空位失敗：", err))
      .finally(() => setLoading(false))
  }, [city, movie, date, people, starttime, endtime])

  // 4. 依影城分組顯示
  const groupedByCinema = results.reduce((groups, r) => {
    if (!groups[r.cinema]) groups[r.cinema] = []
    groups[r.cinema].push(r)
    return groups
  }, {})

  const handleShowingClick = (cinema, showing) => {
    navigate("/booking", { state: { movie, date, cinema, showings: showing } })
  }

  return (
    <div className="searchseats-page">
      <h1>快搜條件</h1>
      <div className="searchseats-info">
        <p>地區：{city}</p>
        <p>影片：{movie}</p>
        <p>日期：{date}</p>
        <p>人數：{people} 人</p>
        <p>時段：{starttime} ~ {endtime}</p>
      </div>

      <h1>快搜空位結果</h1>
      {loading && <p>搜尋中⋯</p>}
      {!loading && results.length === 0 && <p>沒有符合的場次</p>}
      {!loading && Object.entries(groupedByCinema).map(([cinema, showings]) => (
        <div key={cinema} className="searchseats-cinema">
          <h2>{cinema}</h2>
          <div className="searchseats-showings">
            {showings.map(r => (
              <button
                key={r.showing}
                className="btn"
                onClick={() => handleShowingClick(cinema, r.showing)}>
                {r.showing}（剩 {r.available} 位）
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}