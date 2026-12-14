import {Link,useNavigate} from 'react-router-dom'
import {getAuth,signOut} from 'firebase/auth'
import { app } from './firebase';
import { useAuth } from './AuthContext';
import MoviesDropdown from './MoviesDropdown'

export default function Navbar() {
  const {currentUser} = useAuth();
  const navigate = useNavigate();
  const handleLogout = async () => {
    const auth = getAuth(app);
    await signOut(auth);
    navigate('/');
  }
  return (
    <nav className="navbar">
      <Link to="/" className="navbar-logo">CineBook</Link>
      <div className="navbar-links">
       <Link to="/">首頁</Link>
       <Link to="/theater">影城介紹</Link>
       <MoviesDropdown />
       {currentUser ? (
        <>
        <span>{currentUser.email}</span>
        <button onClick={handleLogout}>登出</button>
        </>
       ) : (
        <>
        <Link to="/login">登入</Link>
        <Link to="/register">註冊</Link>
        </>
       )}
      </div> 
    </nav>
  )
}