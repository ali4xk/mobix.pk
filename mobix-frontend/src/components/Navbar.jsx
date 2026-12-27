import { NavLink, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useSaved } from '../context/Saved'
import './Navbar.css'

export default function Navbar() {
  const { user, logout } = useAuth()
  const { ids } = useSaved()
  return (
    <header className="navbar">
      <nav className="navbar-inner" aria-label="Main">
        <Link to="/" className="navbar-logo">
          mobix<span>.pk</span>
        </Link>
        <div className="navbar-links">
          <NavLink to="/browse">Browse</NavLink>
          {!user && <Link to="/browse?category=mobile">Phones</Link>}
          {!user && <Link to="/browse?category=accessory">Accessories</Link>}
          <NavLink to="/how-it-works">How it works</NavLink>
          {user && <NavLink to="/dashboard">My listings</NavLink>}
          {user && (
            <NavLink to="/messages">
              <i aria-hidden="true" className="ti ti-message-circle" /> Messages
            </NavLink>
          )}
        </div>
        <div className="navbar-actions">
          <NavLink to="/saved" aria-label={'Saved listings (' + ids.length + ')'}>
            <i aria-hidden="true" className="ti ti-heart" />
            <span>Saved</span>
            {ids.length > 0 && <b>{ids.length}</b>}
          </NavLink>
          {user ? (
            <button className="navbar-logout" aria-label="Log out" title="Log out" onClick={logout}>
              <i aria-hidden="true" className="ti ti-logout" />
            </button>
          ) : (
            <Link to="/login">Login</Link>
          )}
          <Link to="/create-listing" className="btn-post">
            <i aria-hidden="true" className="ti ti-plus" /> Sell
          </Link>
        </div>
      </nav>
    </header>
  )
}
