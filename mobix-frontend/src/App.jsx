import { SavedProvider } from './context/Saved'
import { useEffect } from 'react'
import { useAuth } from './context/AuthContext'
import { Link, Routes, Route, Navigate, Outlet, useLocation } from 'react-router-dom'
import Navbar from './components/Navbar'
import Home, { Saved } from './pages/Home'
import Browse from './pages/Browse'
import ListingDetail from './pages/ListingDetail'
import Login from './pages/Login'
import Register from './pages/Register'
import Dashboard from './pages/Dashboard'
import CreateListing from './pages/CreateListing'
import Messages from './pages/Messages'
import HowItWorks from './pages/HowItWorks'

function PrivateRoutes() {
  const { user } = useAuth()
  const { pathname, search } = useLocation()
  return user ? (
    <Outlet key={pathname} />
  ) : (
    <Navigate to="/login" state={{ from: pathname + search }} replace />
  )
}

export default function App() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return (
    <SavedProvider>
      <Navbar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/saved" element={<Saved />} />
        <Route path="/browse" element={<Browse />} />
        <Route path="/listing/:id" element={<ListingDetail />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/how-it-works" element={<HowItWorks />} />
        <Route element={<PrivateRoutes />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/create-listing" element={<CreateListing key="new" />} />
          <Route path="/messages" element={<Messages />} />
          <Route path="/messages/:listingId/:userId" element={<Messages />} />
          <Route path="/listing/:id/edit" element={<CreateListing key="edit" />} />
        </Route>
        <Route
          path="*"
          element={
            <main className="empty">
              Page not found. <a href="/">Back to Mobix</a>
            </main>
          }
        />
      </Routes>
      {!pathname.startsWith('/messages') && (
        <footer className="site-foot">
          <Link to="/">Mobix.pk</Link>
          <Link to="/browse">Browse</Link>
          <Link to="/how-it-works">Buying and selling</Link>
        </footer>
      )}
    </SavedProvider>
  )
}
