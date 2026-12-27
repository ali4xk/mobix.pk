import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import './Hero.css'

import { categories } from '../catalog'
const CITIES = ['Any city', 'Lahore', 'Karachi', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'Multan', 'Peshawar']
const PRICE_RANGES = [
  { label: 'Any price', min: '', max: '' },
  { label: 'Under Rs. 20,000', min: '', max: '20000' },
  { label: 'Rs. 20,000 – 50,000', min: '20000', max: '50000' },
  { label: 'Rs. 50,000 – 100,000', min: '50000', max: '100000' },
  { label: 'Rs. 100,000 – 200,000', min: '100000', max: '200000' },
  { label: 'Above Rs. 200,000', min: '200000', max: '' },
]
const POPULAR_TAGS = ['iPhone 13', 'Samsung S22', 'MacBook', 'AirPods', 'PlayStation 5', 'iPad']

export default function Hero() {
  const navigate = useNavigate()
  const [category, setCategory] = useState('')
  const [city, setCity] = useState('Any city')
  const [priceRange, setPriceRange] = useState(PRICE_RANGES[0])
  const [query, setQuery] = useState('')

  const handleSearch = () => {
    const params = new URLSearchParams()
    if (category) params.set('category', category)
    if (query.trim()) params.set('search', query.trim())
    if (city !== 'Any city') params.set('city', city)
    if (priceRange.min) params.set('min_price', priceRange.min)
    if (priceRange.max) params.set('max_price', priceRange.max)
    navigate(`/browse?${params.toString()}`)
  }

  const handleTag = (tag) => {
    navigate(`/browse?search=${encodeURIComponent(tag)}`)
  }



  return (
    <section className="hero">
      <div className="hero-inner">
        <div className="hero-badge">🇵🇰 Electronics marketplace in Pakistan</div>
        <h1 className="hero-title">
          Buy & sell <span>used electronics</span>
        </h1>
        <p className="hero-sub">Find phones, accessories and more in your city.</p>

        <form className="market-search" onSubmit={e => { e.preventDefault(); handleSearch() }}>
          <input type="search" aria-label="Search electronics" placeholder="Search phones, accessories and more" value={query} onChange={e => setQuery(e.target.value)} />
          <select aria-label="Category" value={category} onChange={e => setCategory(e.target.value)}>
            <option value="">All categories</option>
            {Object.entries(categories).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
          <select aria-label="City" value={city} onChange={e => setCity(e.target.value)}>
            {CITIES.map(c => <option key={c}>{c}</option>)}
          </select>
          <select aria-label="Price range" value={priceRange.label} onChange={e => setPriceRange(PRICE_RANGES.find(p => p.label === e.target.value))}>
            {PRICE_RANGES.map(p => <option key={p.label}>{p.label}</option>)}
          </select>
          <button className="search-btn" type="submit"><i className="ti ti-search" /> Search</button>
        </form>

        <div className="search-tags">
          {POPULAR_TAGS.map(tag => (
            <button key={tag} className="tag" onClick={() => handleTag(tag)}>{tag}</button>
          ))}
        </div>
      </div>
    </section>
  )
}
