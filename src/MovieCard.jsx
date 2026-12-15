import { Link } from 'react-router-dom'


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