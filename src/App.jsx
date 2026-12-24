import { Routes, Route, useLocation} from 'react-router-dom'
import HomePage from './HomePage'
import MovieDetailPage from './MovieDetailPage'
import BookingPage from './BookingPage'
import SeatPage from './SeatPage'
import Navbar from './Navbar'
import BookingNavbar from './BookingNavbar'
import SearchSeatsPage from './SearchSeatsPage'
import BookingSeatPage from './BookingSeatPage'
import OrderSummaryPage from './OrderSummaryPage'
import RegisterPage from  './RegisterPage'
import LoginPage from './LoginPage'
import BookingRecordsPage from './BookingRecordsPage'
import MoviesPage from './MoviesPage'
import TheaterPage from './TheaterPage'
import ServerWakeNotice from './ServerWakeNotice'

export default function App() {
  const location = useLocation();
  const isBookingPage = location.pathname === "/booking" || location.pathname === "/seat" || location.pathname === "/booking-seat" || location.pathname === "/order-summary" || location.pathname === "/search-seats" || location.pathname === "/booking-records"
  
  return (
    <div>
      <ServerWakeNotice />
      {isBookingPage ? <BookingNavbar /> : <Navbar />}
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/movie/:id" element={<MovieDetailPage />} />
        <Route path="/booking" element={<BookingPage />} />
        <Route path="/seat" element={<SeatPage />} />
        <Route path="/booking-seat" element={<BookingSeatPage />} />
        <Route path="/order-summary" element={<OrderSummaryPage />} />
        <Route path="/search-seats" element={<SearchSeatsPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/booking-records" element={<BookingRecordsPage />} />
        <Route path="/movies" element={<MoviesPage />} />
        <Route path="/theater" element={<TheaterPage />} />
      </Routes>
    </div>
  )
}

