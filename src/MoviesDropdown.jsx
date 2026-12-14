import { useState, useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { MOVIE_TABS, fetchMovieLists } from './movieApi'

// 滑鼠移開後等多久才收起（毫秒）
const CLOSE_DELAY = 300

// 導覽列的「電影介紹」
// 電腦：滑鼠移上去原地展開，點下去進入電影介紹頁
// 手機：第一次點展開，再點一次才進入電影介紹頁；點選單外面收起
export default function MoviesDropdown() {

  const [open, setOpen] = useState(false)
  const [hoveredTab, setHoveredTab] = useState("nowPlaying")
  const [movies, setMovies] = useState(null)
  const pointerTypeRef = useRef("mouse")
  const wrapperRef = useRef(null)
  const closeTimerRef = useRef(null)

  const cancelClose = () => clearTimeout(closeTimerRef.current)

  const handleOpen = () => {
    cancelClose() // 移出去又移回來，取消還沒執行的收起
    setOpen(true)
    // 第一次打開時才抓資料，之後用 movieApi 記住的結果
    if (!movies) {
      fetchMovieLists()
        .then(setMovies)
        .catch(err => console.error("讀取電影資料失敗：", err))
    }
  }

  const close = () => {
    cancelClose()
    setOpen(false)
  }

  // 元件移除時清掉計時器
  useEffect(() => cancelClose, [])

  // 手機點選單外面時收起
  useEffect(() => {
    if (!open) return
    const handleOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) close()
    }
    document.addEventListener("pointerdown", handleOutside)
    return () => document.removeEventListener("pointerdown", handleOutside)
  }, [open])

  // 記錄這次是滑鼠還是手指
  const handlePointerDown = (e) => {
    pointerTypeRef.current = e.pointerType
  }

  // 只有滑鼠才用 hover 展開；手指點擊時瀏覽器也會觸發 mouseenter，要排除
  const handleMouseEnter = () => {
    if (pointerTypeRef.current === "mouse") handleOpen()
  }
  // 滑鼠移開不馬上收起，讓滑鼠有時間從「電影介紹」移到下面的選單
  const handleMouseLeave = () => {
    if (pointerTypeRef.current !== "mouse") return
    closeTimerRef.current = setTimeout(() => setOpen(false), CLOSE_DELAY)
  }

  // 手指第一次點「電影介紹」只展開，不換頁
  const handleTitleClick = (e) => {
    if (pointerTypeRef.current !== "mouse" && !open) {
      e.preventDefault()
      handleOpen()
      return
    }
    close()
  }

  return (
    <div
      className="nav-dropdown"
      ref={wrapperRef}
      onPointerDown={handlePointerDown}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}>
      <Link to="/movies" onClick={handleTitleClick}>電影介紹</Link>

      {open && (
        <div className="dropdown-panel">
          <div className="dropdown-inner">
            {/* 左邊：分類，滑過切換右邊的海報，點下去進入對應分頁 */}
            <div className="dropdown-tabs">
              {MOVIE_TABS.map(tab => (
                <Link
                  key={tab.key}
                  to={`/movies?tab=${tab.key}`}
                  className={hoveredTab === tab.key ? "active" : ""}
                  onMouseEnter={() => setHoveredTab(tab.key)}
                  onClick={close}>
                  {tab.label}
                </Link>
              ))}
            </div>

            {/* 右邊：前 5 部電影的海報，點下去進入該電影的介紹頁 */}
            <div className="dropdown-posters">
              {!movies && <p>載入中⋯</p>}
              {movies?.[hoveredTab]?.slice(0, 5).map(movie => (
                <Link key={movie.id} to={`/movie/${movie.id}`} onClick={close}>
                  <img src={`https://image.tmdb.org/t/p/w300${movie.poster_path}`} alt={movie.title} />
                  <p>{movie.title}</p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}