import React, { useState, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { SHOWINGS, cinemasInCity } from './scheduleData'
import { createDefaultSeats} from './seatUtils'
import { apiFetch } from './api'

// 還沒有人點過的場次不在資料庫裡，空位數 = 預設座位扣掉一開始就售出的
const DEFAULT_AVAILABLE = Object.values(createDefaultSeats())
  .filter(seat => seat.status !== 'sold')
  .length

export default function SearchSeatsPage() {

  const location = useLocation()
  const navigate = useNavigate()
  const { city, movie, date, people, starttime, endtime ,movieId} = location.state || {}
  const [results, setResults] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!city || !movie || !date) {
      setLoading(false)
      return
    }

    const cinemas = cinemasInCity(city)
    const showingsInRange = SHOWINGS.filter(t => t >= starttime && t <= endtime)
    const candidates = cinemas.flatMap(cinema =>
      showingsInRange.map(showing => ({ cinema, showing }))
    )

    const params = new URLSearchParams({
      movieId,
      date,
      cinemas: cinemas.join(','),
    })

    apiFetch(`/api/showtimes/availability?${params}`)
      .then(data => {
        // 後端回傳已建立的場次，用「影城_時間」當 key，方便查找
        const availableMap = {}
        data.showtimes.forEach(s => {
          const showing = new Date(s.startTime).toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit', hour12: false })
          availableMap[`${s.cinema}_${showing}`] = s.available
        })

        // 每個候選場次：後端有就用後端的空位數，沒有就是沒人點過，用預設值
        const list = candidates.map(({ cinema, showing }) => ({
          cinema,
          showing,
          available: availableMap[`${cinema}_${showing}`] ?? DEFAULT_AVAILABLE,
        }))

        setResults(list.filter(r => r.available >= people))
      })
      .catch(err => console.error("搜尋空位失敗：", err))
      .finally(() => setLoading(false))
  }, [city, movie, date, people, starttime, endtime, movieId])
      
  const groupedByCinema = results.reduce((groups, r) => {
    if (!groups[r.cinema]) groups[r.cinema] = []
    groups[r.cinema].push(r)
    return groups
  }, {})

  const handleShowingClick = (cinema, showing) => {
    navigate("/booking", { state: { movie, date, cinema, showings: showing ,movieId} })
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