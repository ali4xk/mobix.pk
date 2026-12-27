import { useNavigate } from 'react-router-dom'
import { CITIES } from '../catalog'
import './Hero.css'

export default function Hero({ category, city, onCity, sort }) {
  const navigate = useNavigate()
  function search(event) {
    event.preventDefault()
    const text = event.currentTarget.elements.keyword.value.trim()
    const params = new URLSearchParams()
    if (text) params.set('search', text)
    if (city) params.set('city', city)
    if (category) params.set('category', category)
    if (sort) params.set('sort', sort)
    navigate('/browse?' + params)
  }
  return (
    <section className="hero">
      <h1>
        Find your next <span>upgrade.</span>
      </h1>
      <p>Buy and sell pre-owned electronics across Pakistan.</p>
      <form className="market-search" role="search" onSubmit={search}>
        <i aria-hidden="true" className="ti ti-search" />
        <input
          type="search"
          name="keyword"
          maxLength={200}
          aria-label="Search electronics"
          placeholder="Search phones, accessories and more"
        />
        <label className="market-city">
          <i aria-hidden="true" className="ti ti-map-pin" />
          <select aria-label="City" value={city} onChange={(e) => onCity(e.target.value)}>
            <option value="">All Pakistan</option>
            {CITIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <button className="search-btn">Search</button>
      </form>
    </section>
  )
}
