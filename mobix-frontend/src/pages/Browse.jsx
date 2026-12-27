import { useSearchParams } from 'react-router-dom'
import ListingCard from '../components/ListingCard'
import useListings from '../useListings'
import './Browse.css'

import { categories } from '../catalog'
const CATEGORIES = Object.keys(categories)
const CITIES = ['Lahore', 'Karachi', 'Islamabad', 'Rawalpindi', 'Faisalabad', 'Multan', 'Peshawar']
const CONDITIONS = ['Like New', 'Excellent', 'Good', 'Fair', 'For Parts']

export default function Browse() {
  const [params, setParams] = useSearchParams()
  const filters = Object.fromEntries(params)
  const { listings, loading, error, retry, total, pages, current_page: page } = useListings(params.toString())
  const setFilter = (key, value) => {
    const next = new URLSearchParams(params)
    if (key !== 'page') next.delete('page')
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: ['search', 'min_price', 'max_price'].includes(key) })
  }

  const clearFilters = () => setParams({})

  return (
    <div className="browse-page">
      <input className="catalog-query" type="search" aria-label="Search electronics" placeholder="Search by product, brand or model"
        value={filters.search || ''} onChange={e => setFilter('search', e.target.value)} />
      <div className="browse-inner">
        <aside className="sidebar">
          <div className="sidebar-header">
            <span className="sidebar-title">Filters</span>
            <button className="clear-btn" onClick={clearFilters}>Clear all</button>
          </div>

          <div className="filter-group">
            <div className="filter-label">Category</div>
            {CATEGORIES.map(c => (
              <label key={c} className="filter-option">
                <input type="radio" name="category" checked={filters.category === c}
                  onChange={() => setFilter('category', c)} />
                <span>{categories[c]}</span>
              </label>
            ))}
          </div>

          <div className="filter-group">
            <div className="filter-label">Condition</div>
            {CONDITIONS.map(c => (
              <label key={c} className="filter-option">
                <input type="radio" name="condition" checked={filters.condition === c}
                  onChange={() => setFilter('condition', c)} />
                <span>{c}</span>
              </label>
            ))}
          </div>

          <div className="filter-group">
            <div className="filter-label">City</div>
            {CITIES.map(c => (
              <label key={c} className="filter-option">
                <input type="radio" name="city" checked={filters.city === c}
                  onChange={() => setFilter('city', c)} />
                <span>{c}</span>
              </label>
            ))}
          </div>

          <div className="filter-group">
            <div className="filter-label">Price range</div>
            <div className="price-inputs">
              <input type="number" placeholder="Min" className="price-input"
                min="0" aria-label="min price" value={filters.min_price || ''}
                onChange={e => setFilter('min_price', e.target.value)} />
              <span className="price-sep">—</span>
              <input type="number" placeholder="Max" className="price-input"
                min="0" aria-label="max price" value={filters.max_price || ''}
                onChange={e => setFilter('max_price', e.target.value)} />
            </div>
          </div>
        </aside>

        <main className="browse-main">
          <div className="browse-header">
            <h1 className="browse-title">
              {filters.search ? `Results for "${filters.search}"` : 'Browse listings'}
            </h1>
            <span className="browse-count">{!loading && !error && total + ' listings'}</span>
          </div>

          {!loading && error ? (
            <div role="alert" className="empty">{error} <button className="cat-tab" onClick={retry}>Retry</button></div>
          ) : loading ? (
            <div className="loading"><i className="ti ti-loader-2 spin" /> Loading...</div>
          ) : listings.length === 0 ? (
            <div className="empty">
              <i className="ti ti-inbox" />
              <p>No listings found. Try adjusting your filters.</p>
            </div>
          ) : (
            <div className="listings-grid">
              {listings.map(l => <ListingCard key={l.id} listing={l} />)}
            </div>
          )}
          {!loading && !error && pages > 1 && (
            <nav className="pager" aria-label="Listing pages">
              <button disabled={page <= 1} onClick={() => setFilter('page', page - 1)}>Previous</button>
              {page} / {pages}
              <button disabled={page >= pages} onClick={() => setFilter('page', page + 1)}>Next</button>
            </nav>
          )}
        </main>
      </div>
    </div>
  )
}
