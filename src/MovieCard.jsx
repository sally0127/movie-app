import { Link } from 'react-router-dom'

// 電影卡片：首頁和電影介紹頁共用，點擊進入電影詳細頁
export default function MovieCard({ movie }) {
  return (
    <li className="movie-card">
      <Link to={`/movie/${movie.id}`}>
        <img src={`https://image.tmdb.org/t/p/w500${movie.poster_path}`} alt={movie.title} />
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
  )
}