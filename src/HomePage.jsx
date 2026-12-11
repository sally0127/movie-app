import { useState } from "react";
import { useEffect } from "react";
import "./App.css";
import { Link } from 'react-router-dom'
import { useNavigate } from 'react-router-dom'
import { CITIES, DATES, TIME_SLOTS, PEOPLE_OPTIONS } from './scheduleData'
const API_KEY = import.meta.env.VITE_API_KEY;;

export default function HomePage() {
  const [query, setQuery] = useState("");
  const [movies, setMovies] = useState([]);         // 搜尋結果（保留）
  const [categories, setCategories] = useState({}); // 新增：首頁四個分類
  const [currentIndex, setCurrentIndex] = useState(0);
  const [cinema, setCinema] = useState("")
  const [selectedMovie, setSelectedMovie] = useState("")
  const [date, setDate] = useState("")
  const [showings, setShowings] = useState("")
  const [city, setCity] = useState("")
  const [people, setPeople] = useState("")
  const [startTime, setStartTime] = useState("")
  const [endTime, setEndTime] = useState("")
  // 快搜空位用自己的影片和日期，跟快速訂票互不影響
  const [searchMovie, setSearchMovie] = useState("")
  const [searchDate, setSearchDate] = useState("")
  const [activeTab, setActiveTab] = useState("booking") //紀錄目前哪個tab被點擊
  const navigate = useNavigate()
  const [error, setError] = useState(false)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!categories.popular?.length) return//資料還沒來就不執行
    const timer = setInterval(() => {
      setCurrentIndex(i => (i + 1) % categories.popular.length);
    }, 3000);
    return () => clearInterval(timer);
  }, [categories.popular]);

  useEffect(() => {
    if (query === "") {
      // 呼叫四個分類 API
      Promise.all([
        fetch(`https://api.themoviedb.org/3/movie/popular?api_key=${API_KEY}`),
        fetch(`https://api.themoviedb.org/3/movie/now_playing?api_key=${API_KEY}`),
        fetch(`https://api.themoviedb.org/3/movie/upcoming?api_key=${API_KEY}`),
        fetch(`https://api.themoviedb.org/3/movie/top_rated?api_key=${API_KEY}`),
      ])
        .then(responses => Promise.all(responses.map(r => r.json())))
        .then(([popular, nowPlaying, upcoming, topRated]) => {
          setCategories({
            popular: popular.results,
            nowPlaying: nowPlaying.results,
            upcoming: upcoming.results,
            topRated: topRated.results,
          });
        });
    } else {
      const timer = setTimeout(() => {
        //API開始呼叫前 → true
        setLoading(true)
        // 呼叫搜尋 API
        fetch(`https://api.themoviedb.org/3/search/movie?query=${query}&api_key=${API_KEY}`)
          .then(r => r.json())
          .then(data => {
            setMovies(data.results)
            setLoading(false)  //API完成 → false})
              .catch(error => {
                console.error("搜尋電影時發生錯誤:", error);
                setError(true);
                setLoading(false)  //API失敗也要 → false
              });
          }, 500); // 設定錯誤狀態

        return () => clearTimeout(timer);
      })
    }
  }, [query]);

  const handleBooking = () => {
    if (!cinema || !selectedMovie || !date || !showings) {
      alert("請填寫完整訂票資訊");
      return
    }
    const movieTitle = categories.popular?.find(m => m.id === Number(selectedMovie))?.title
    navigate("/booking", { state: { movie: movieTitle, date, cinema, showings } });
  }

  const handleBookingSeatSearch = () => {
    if (!cinema || !selectedMovie || !date || !showings) {
      alert("請填寫完整搜尋資訊");
      return
    }
    const movieTitle = categories.popular?.find(m => m.id === Number(selectedMovie))?.title
    navigate("/seat", { state: { cinema, movie: movieTitle, date, showings } });
  }

  // 連動選單：上層一改，下層就清空
  const handleCityChange = (value) => {
    setCity(value)
    setSearchMovie("")
    setSearchDate("")
  }

  const handleSearchMovieChange = (value) => {
    setSearchMovie(value)
    setSearchDate("")
  }

  const handleStartTimeChange = (value) => {
    setStartTime(value)
    // 已選的結束時間如果不在開始時間之後，就清掉
    if (endTime && endTime <= value) setEndTime("")
  }

  const handleSeatSearch = () => {
    if (!city || !searchMovie || !searchDate || !people || !startTime || !endTime) {
      alert("請填寫完整搜尋資訊")
      return
    }
    const movieTitle = categories.popular?.find(m => m.id === Number(searchMovie))?.title
    navigate("/search-seats", {
      state: { city, movie: movieTitle, date: searchDate, people: Number(people), starttime: startTime, endtime: endTime }
    })
  }

  const announcements = [{
    id: 0,
    date: "2026/07/13",
    content: "會員系統例行維護公告",
  }, {
    id: 1,
    date: "2026/06/26",
    content: "舊版官方APP 07/01終止服務",
  },
  {
    id: 2,
    date: "2026/05/28",
    content: "維護購票權益- 敬老愛心票領取贈品須知",
  },
  {
    id: 3,
    date: "2026/05/15",
    content: "會員生日禮權益調整公告",
  }
  ];

  return (
    <div className="container">
      {error && <p className="error-message">載入失敗，請稍後再試 😢</p>}
      <div className="header">
        <input className="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="search..." />
      </div>
      {query === "" ? (

        <div>
          {/*輪播Banner*/}
          {categories.popular?.length > 0 && (
            <div className="banner">
              <Link to={`/movie/${categories.popular[currentIndex].id}`}>
                <img src={`https://image.tmdb.org/t/p/original${categories.popular[currentIndex].backdrop_path}`} />
                <div className="banner-info">
                  <h2>{categories.popular[currentIndex].title}</h2>
                  <p>{categories.popular[currentIndex].overview}</p>
                </div>
              </Link>
            </div>
          )}
          <div className="booking-announcements">
            {/*左邊:訂票表單*/}
            <div className="booking-form">
              {/* 電影訂票表單 */}
              <div className="booking-tabs">
                <button onClick={() => setActiveTab("booking")}>快速訂票</button>
                <button onClick={() => setActiveTab("search")}>快搜空位</button>
              </div>
              {activeTab === "booking" ? (
                <div>
                  <select value={cinema} onChange={e => setCinema(e.target.value)}>
                    <option value="">請選擇影城</option>
                    <option value="台北信義威秀影城">台北信義威秀影城</option>
                    <option value="台中大遠百威秀影城">台中大遠百威秀影城</option>
                    <option value="高雄大遠百威秀影城">高雄大遠百威秀影城</option>
                  </select>
                  <select value={selectedMovie} onChange={e => setSelectedMovie(e.target.value)}>
                    <option value="">請選擇影片</option>
                    {categories.popular?.map(movie => (
                      <option key={movie.id} value={movie.id}>{movie.title}</option>
                    ))}
                  </select>
                  <select value={date} onChange={e => setDate(e.target.value)}>
                    <option value="">請選擇日期</option>
                    <option value="2026-05-23">2026/05/23</option>
                    <option value="2026-05-24">2026/05/24</option>
                    <option value="2026-05-25">2026/05/25</option>
                  </select>
                  <select value={showings} onChange={e => setShowings(e.target.value)}>
                    <option value="">請選擇場次</option>
                    <option value="10:00">10:00</option>
                    <option value="14:00">14:00</option>
                    <option value="18:00">18:00</option>
                  </select>
                  <div className="booking-buttons">
                    <button onClick={handleBooking} className="btn">前往訂票</button>
                    <button onClick={handleBookingSeatSearch} className="btn">查看座位</button>
                  </div>
                </div>
              ) : (
                //快搜空位
                <div>
                  <select value={city} onChange={e => handleCityChange(e.target.value)}>
                    <option value="">請選擇地區</option>
                    {CITIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <select value={searchMovie} onChange={e => handleSearchMovieChange(e.target.value)} disabled={!city}>
                    <option value="">{city ? "請選擇影片" : "請先選擇地區"}</option>
                    {categories.popular?.map(movie => (
                      <option key={movie.id} value={movie.id}>{movie.title}</option>
                    ))}
                  </select>
                  <select value={searchDate} onChange={e => setSearchDate(e.target.value)} disabled={!searchMovie}>
                    <option value="">{searchMovie ? "請選擇日期" : "請先選擇影片"}</option>
                    {DATES.map(d => <option key={d} value={d}>{d.replaceAll("-", "/")}</option>)}
                  </select>
                  <select value={people} onChange={e => setPeople(e.target.value)}>
                    <option value="">幾人</option>
                    {PEOPLE_OPTIONS.map(n => <option key={n} value={n}>{n} 人</option>)}
                  </select>
                  <div className="time-range">
                    <select value={startTime} onChange={e => handleStartTimeChange(e.target.value)}>
                      <option value="">時段（起）</option>
                      {TIME_SLOTS.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                    <span>~</span>
                    <select value={endTime} onChange={e => setEndTime(e.target.value)}>
                      <option value="">時段（迄）</option>
                      {TIME_SLOTS.filter(t => !startTime || t > startTime).map(t => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>
                  <button onClick={handleSeatSearch} className="btn">搜尋空位</button>
                </div>
              )}
            </div>
            {/*右邊:最新公告*/}
            <div className="announcement">
              <h2>最新公告</h2>
              {announcements.map(announcement => (
                <div key={announcement.id} className="announcement-item">
                  <span className="announcement-date">{announcement.date}</span>
                  <span className="announcement-content">{announcement.content}</span>
                </div>
              ))}
            </div>
          </div>

          {/* 首頁：四個分類*/}
          <div>
            <section>
              <h2>熱門電影</h2>
              <ul className="movie-grid">
                {categories.popular?.map(movie => (
                  <li key={movie.id} className="movie-card">
                    <Link to={`/movie/${movie.id}`}>
                      <img src={`https://image.tmdb.org/t/p/w500${movie.poster_path}`} />
                      <div>
                        <p className="title">{movie.title}</p>
                        <p className="overview">{movie.overview}</p>
                        <div className="meta">
                          <span>{movie.release_date}</span>
                          <span> · </span>
                          <span>⭐ {movie.vote_average}</span>
                        </div>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
            <section>
              <h2>正在上映</h2>
              <ul className="movie-grid">
                {categories.nowPlaying?.map(movie => (
                  <li key={movie.id} className="movie-card">
                    <Link to={`/movie/${movie.id}`}>
                      <img src={`https://image.tmdb.org/t/p/w500${movie.poster_path}`} />
                      <div>
                        <p className="title">{movie.title}</p>
                        <p className="overview">{movie.overview}</p>
                        <div className="meta">
                          <span>{movie.release_date}</span>
                          <span> · </span>
                          <span>⭐ {movie.vote_average}</span>
                        </div>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
            <section>
              <h2>即將上映</h2>
              <ul className="movie-grid">
                {categories.upcoming?.map(movie => (
                  <li key={movie.id} className="movie-card">
                    <Link to={`/movie/${movie.id}`}>
                      <img src={`https://image.tmdb.org/t/p/w500${movie.poster_path}`} />
                      <div>
                        <p className="title">{movie.title}</p>
                        <p className="overview">{movie.overview}</p>
                        <div className="meta">
                          <span>{movie.release_date}</span>
                          <span> · </span>
                          <span>⭐ {movie.vote_average}</span>
                        </div>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
            <section>
              <h2>高評分電影</h2>
              <ul className="movie-grid">
                {categories.topRated?.map(movie => (
                  <li key={movie.id} className="movie-card">
                    <Link to={`/movie/${movie.id}`}>
                      <img src={`https://image.tmdb.org/t/p/w500${movie.poster_path}`} />
                      <div>
                        <p className="title">{movie.title}</p>
                        <p className="overview">{movie.overview}</p>
                        <div className="meta">
                          <span>{movie.release_date}</span>
                          <span> · </span>
                          <span>⭐ {movie.vote_average}</span>
                        </div>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      ) : (
        <div>
          {loading ? (
            <p className="loading">載入中...</p> //loading時顯示這個
          ) : (
            <div>
              {/* 搜尋結果*/}
              {query !== "" && movies.length === 0 ? (
                <p className="empty-state">找不到符合的電影</p>
              ) : (
                <ul className="movie-grid">
                  {movies.map(movie => (
                    <li key={movie.id} className="movie-card">
                      <Link to={`/movie/${movie.id}`}>
                        <img src={`https://image.tmdb.org/t/p/w500${movie.poster_path}`} />
                        <div>
                          <p className="title">{movie.title}</p>
                          <p className="overview">{movie.overview}</p>
                          <div className="meta">
                            <span>{movie.release_date}</span>
                            <span> · </span>
                            <span>⭐ {movie.vote_average}</span>
                          </div>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}