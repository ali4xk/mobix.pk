import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import api from '../api'
import { useAuth } from '../context/AuthContext'
import './Auth.css'

export default function Login() {
  const { state } = useLocation()
  const { login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await api.post('/auth/login', form)
      login(res.data.user, res.data.token)
      navigate(state?.from || '/', { replace: true })
    } catch (err) {
      setError(err.response?.data?.error || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <i aria-hidden="true" className="ti ti-lock" />
        </div>
        <h1 className="auth-title">Welcome back</h1>
        <p className="auth-sub">Login to your account</p>

        {error && (
          <div className="auth-error" role="alert">
            <i aria-hidden="true" className="ti ti-alert-circle" /> {error}
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="field-email">
              Email
            </label>
            <input
              className="form-input"
              type="email"
              autoComplete="email"
              name="email"
              id="field-email"
              placeholder="you@example.com"
              value={form.email}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="field-password">
              Password
            </label>
            <input
              className="form-input"
              type="password"
              name="password"
              id="field-password"
              placeholder="Enter your password"
              value={form.password}
              onChange={handleChange}
              required
            />
          </div>

          <button className="auth-btn" type="submit" disabled={loading}>
            {loading ? <i aria-hidden="true" className="ti ti-loader-2 spin" /> : 'Login'}
          </button>
        </form>

        <p className="auth-switch">
          Don't have an account?{' '}
          <Link state={state} to="/register">
            Register
          </Link>
        </p>
      </div>
    </div>
  )
}
