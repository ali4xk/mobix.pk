import { useState } from 'react'
import { categories, CONDITIONS, CITIES } from '../catalog'
import { useSearchParams } from 'react-router-dom'
import ListingCard, { Sort, Skeletons } from '../components/ListingCard'
import useListings from '../useListings'
import './Browse.css'

const CATEGORIES = Object.keys(categories)

export default function Browse() {
  const [expanded, setExpanded] = useState(false)
  const [params, setParams] = useSearchParams()
  const filters = Object.fromEntries(params)
  const {
    listings,
    loading,
    error,
    retry,
    total,
    pages,
    current_page: page,
  } = useListings(params.toString())
  const setFilter = (key, value) => {
    const next = new URLSearchParams(params)
    if (key !== 'page') next.delete('page')
    if (value) next.set(key, value)
    else next.delete(key)
    if (key === 'page') window.scrollTo(0, 0)
    setParams(next, { replace: ['search', 'min_price', 'max_price'].includes(key) })
  }

  const clearFilters = () => setParams({})

  return (
    <div className="browse-page">
      <div className="browse-tools">
        <button
          className="cat-tab filter-toggle"
          aria-expanded={expanded}
          aria-controls="filters"
          onClick={() => setExpanded(!expanded)}
        >
          <i aria-hidden="true" className="ti ti-adjustments-horizontal" /> Filters
        </button>
        <input
          className="catalog-query"
          maxLength={200}
          type="search"
          aria-label="Search electronics"
          placeholder="Search by product, brand or model"
          value={filters.search || ''}
          onChange={(e) => setFilter('search', e.target.value)}
        />
        <Sort value={filters.sort} onChange={(v) => setFilter('sort', v)} />
      </div>
      <div className="browse-inner">
        <aside id="filters" className={expanded ? 'sidebar expanded' : 'sidebar'}>
          <div className="sidebar-header">
            <span className="sidebar-title">Filters</span>
            <button className="clear-btn" onClick={clearFilters}>
              Clear all
            </button>
          </div>

          <div className="filter-group">
            <div className="filter-label">Category</div>
            {CATEGORIES.map((c) => (
              <label key={c} className="filter-option">
                <input
                  type="checkbox"
                  name="category"
                  checked={filters.category === c}
                  onChange={() => setFilter('category', filters.category === c ? '' : c)}
                />
                <span>{categories[c]}</span>
              </label>
            ))}
          </div>

          <div className="filter-group">
            <div className="filter-label">Condition</div>
            {CONDITIONS.map((c) => (
              <label key={c} className="filter-option">
                <input
                  type="checkbox"
                  name="condition"
                  checked={filters.condition === c}
                  onChange={() => setFilter('condition', filters.condition === c ? '' : c)}
                />
                <span>{c}</span>
              </label>
            ))}
          </div>

          <div className="filter-group">
            <div className="filter-label">City</div>
            {CITIES.map((c) => (
              <label key={c} className="filter-option">
                <input
                  type="checkbox"
                  name="city"
                  checked={filters.city === c}
                  onChange={() => setFilter('city', filters.city === c ? '' : c)}
                />
                <span>{c}</span>
              </label>
            ))}
          </div>

          <div className="filter-group">
            <div className="filter-label">Price range</div>
            <div className="price-inputs">
              <input
                type="number"
                placeholder="Min"
                className="price-input"
                min="0"
                aria-label="min price"
                value={filters.min_price || ''}
                onChange={(e) => setFilter('min_price', e.target.value)}
              />
              <span className="price-sep">—</span>
              <input
                type="number"
                placeholder="Max"
                className="price-input"
                min="0"
                aria-label="max price"
                value={filters.max_price || ''}
                onChange={(e) => setFilter('max_price', e.target.value)}
              />
            </div>
          </div>
          <button className="filter-toggle cat-tab" onClick={() => setExpanded(false)}>
            Show results
          </button>
        </aside>

        <main className="browse-main">
          <div className="browse-header">
            <h1 className="browse-title">
              {filters.search ? `Results for "${filters.search}"` : 'Browse listings'}
            </h1>
            <span className="browse-count">{!loading && !error && total + ' listings'}</span>
          </div>

          {!loading && error ? (
            <div role="alert" className="empty">
              {error}{' '}
              <button className="cat-tab" onClick={retry}>
                Retry
              </button>
            </div>
          ) : loading ? (
            <Skeletons />
          ) : listings.length === 0 ? (
            <div className="empty">
              <i aria-hidden="true" className="ti ti-inbox" />
              <p>No listings found. Try adjusting your filters.</p>
              <button className="cat-tab" onClick={clearFilters}>
                Clear filters
              </button>
            </div>
          ) : (
            <div className="listings-grid">
              {listings.map((l) => (
                <ListingCard key={l.id} listing={l} />
              ))}
            </div>
          )}
          {!loading && !error && pages > 1 && (
            <nav className="pager" aria-label="Listing pages">
              <button disabled={page <= 1} onClick={() => setFilter('page', page - 1)}>
                Previous
              </button>
              {page} / {pages}
              <button disabled={page >= pages} onClick={() => setFilter('page', page + 1)}>
                Next
              </button>
            </nav>
          )}
        </main>
      </div>
    </div>
  )
}
