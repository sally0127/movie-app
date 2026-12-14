import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import MovieCard from './MovieCard'
import { MOVIE_TABS, fetchMovieLists } from './movieApi'

// 電影介紹：分成熱售中、即將上映兩類
// 分頁記在網址上（/movies?tab=upcoming），下拉選單才能直接連到指定分頁
export default function MoviesPage() {

  const [searchParams, setSearchParams] = useSearchParams()
  const activeTab = searchParams.get("tab") === "upcoming" ? "upcoming" : "nowPlaying"
  const [movies, setMovies] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    fetchMovieLists()
      .then(setMovies)
      .catch(err => {
        console.error("讀取電影資料失敗：", err)
        setError(true)
      })
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="movies-page">
      <h1>電影介紹</h1>
      <div className="movies-tabs">
        {MOVIE_TABS.map(tab => (
          <button
            key={tab.key}
            className={activeTab === tab.key ? "active" : ""}
            onClick={() => setSearchParams({ tab: tab.key })}>
            {tab.label}
          </button>
        ))}
      </div>

      {loading && <p>載入中⋯</p>}
      {error && <p>載入失敗，請稍後再試</p>}
      {!loading && !error && (
        <ul className="movie-grid">
          {movies[activeTab]?.map(movie => (
            <MovieCard key={movie.id} movie={movie} />
          ))}
        </ul>
      )}
    </div>
  )
}