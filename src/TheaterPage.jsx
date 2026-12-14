import { useNavigate } from 'react-router-dom'
import { CINEMAS, DATES, SHOWINGS } from './scheduleData'
import { SEAT_ROWS } from './seatUtils'

// 影城介紹：影城、座位數、場次都讀共用資料，改 scheduleData 這頁就跟著變
export default function TheaterPage() {

  const navigate = useNavigate()
  const seatCount = SEAT_ROWS.flat().length

  // 帶著地區回首頁，直接打開快搜空位
  const handleSearch = (city) => {
    navigate("/", { state: { searchCity: city } })
  }

  return (
    <div className="theater-page">
      <h1>影城介紹</h1>
      <p className="theater-note">
        開放訂票日期：{DATES[0].replaceAll("-", "/")} – {DATES[DATES.length - 1].replaceAll("-", "/")}
      </p>

      <div className="theater-list">
        {CINEMAS.map(cinema => (
          <div key={cinema.name} className="theater-card">
            <span className="theater-city">{cinema.city}</span>
            <h2>{cinema.name}</h2>
            <p>座位數：{seatCount} 席</p>
            <p>每日場次</p>
            <div className="theater-showings">
              {SHOWINGS.map(time => <span key={time}>{time}</span>)}
            </div>
            <button className="btn" onClick={() => handleSearch(cinema.city)}>
              查詢{cinema.city}空位
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}