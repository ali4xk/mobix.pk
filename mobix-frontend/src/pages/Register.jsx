import { CITIES } from '../catalog'
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import api from '../api'
import { useAuth } from '../context/AuthContext'
import './Auth.css'

export default function Register() {
  const { login } = useAuth()
  const { state } = useLocation()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', city: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await api.post('/auth/register', form)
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
          <i aria-hidden="true" className="ti ti-user-plus" />
        </div>
        <h1 className="auth-title">Create account</h1>
        <p className="auth-sub">Create your profile to sell and message other members.</p>

        {error && (
          <div className="auth-error" role="alert">
            <i aria-hidden="true" className="ti ti-alert-circle" /> {error}
          </div>
        )}

        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="field-name">
              Full name
            </label>
            <input
              className="form-input"
              type="text"
              name="name"
              id="field-name"
              placeholder="Muhammad Ali"
              value={form.name}
              onChange={handleChange}
              required
            />
          </div>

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
            <label className="form-label" htmlFor="field-phone">
              Phone number
            </label>
            <input
              className="form-input"
              type="tel"
              autoComplete="tel"
              name="phone"
              id="field-phone"
              placeholder="03001234567"
              value={form.phone}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="field-city">
              City
            </label>
            <select
              className="form-input"
              name="city"
              id="field-city"
              value={form.city}
              onChange={handleChange}
              required
            >
              <option value="">Select your city</option>
              {CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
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
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={form.password}
              onChange={handleChange}
              required
            />
          </div>

          <button className="auth-btn" type="submit" disabled={loading}>
            {loading ? <i aria-hidden="true" className="ti ti-loader-2 spin" /> : 'Create account'}
          </button>
        </form>

        <p className="auth-switch">
          Already have an account?{' '}
          <Link state={state} to="/login">
            Login
          </Link>
        </p>
      </div>
    </div>
  )
}
