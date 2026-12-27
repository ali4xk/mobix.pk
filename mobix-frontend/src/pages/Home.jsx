import { useState } from 'react'
import Hero from '../components/Hero'
import TrustBar from '../components/TrustBar'
import ListingCard from '../components/ListingCard'
import useListings from '../useListings'
import './Home.css'

import { categories } from '../catalog'

const CATEGORIES = Object.entries({ '': 'All', ...categories })

export default function Home() {
  const [activeCategory, setActiveCategory] = useState('')
  const { listings, loading, error, retry } = useListings(activeCategory ? 'category=' + activeCategory : '')

  return (
    <>
      <Hero />
      <TrustBar />
      <main className="home-main">
        <div className="home-inner">
          <div className="section-header">
            <h2 className="section-title">Latest listings</h2>
            <div className="category-tabs">
              {CATEGORIES.map(([value, label]) => (
                <button
                  key={value}
                  className={`cat-tab ${activeCategory === value ? 'active' : ''}`}
                  onClick={() => setActiveCategory(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {!loading && error ? (
            <div role="alert" className="empty">{error} <button className="cat-tab" onClick={retry}>Retry</button></div>
          ) : loading ? (
            <div className="loading">
              <i className="ti ti-loader-2 spin" />
              Loading listings...
            </div>
          ) : listings.length === 0 ? (
            <div className="empty">
              <i className="ti ti-inbox" />
              <p>No listings yet. Be the first to post!</p>
            </div>
          ) : (
            <div className="listings-grid">
              {listings.map(listing => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          )}
        </div>
      </main>
    </>
  )
}
