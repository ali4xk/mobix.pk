import { formatPrice } from '../catalog'
import { Link } from 'react-router-dom'
import { useState } from 'react'
import { SaveButton } from '../context/Saved'
import './ListingCard.css'

function age(date) {
  const minutes = Math.floor((Date.now() - Date.parse(date)) / 60000)
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return minutes + ' min ago'
  if (minutes < 1440) return Math.floor(minutes / 60) + ' hr ago'
  return Math.floor(minutes / 1440) + 'd ago'
}

export default function ListingCard({ listing }) {
  const [broken, setBroken] = useState(false)
  return (
    <article className="listing-card">
      <Link to={'/listing/' + listing.id}>
        <div className="card-img-wrap">
          {listing.image && !broken ? (
            <img loading="lazy" src={listing.image} alt="" onError={() => setBroken(true)} />
          ) : (
            <i role="img" className="ti ti-photo-off" aria-label="Photo unavailable" />
          )}
        </div>
        <div className="card-body">
          <h3 title={listing.title}>{listing.title}</h3>
          <p>
            {listing.model} · {listing.condition}
          </p>
          <strong>{formatPrice(listing.price)}</strong>
          <div className="card-city">
            <span>
              <i aria-hidden="true" className="ti ti-map-pin" /> {listing.city}
            </span>
            <time dateTime={listing.created_at}>{age(listing.created_at)}</time>
          </div>
        </div>
      </Link>
      <SaveButton listing={listing} />
    </article>
  )
}

export function Sort({ value, onChange }) {
  return (
    <select
      className="sort"
      aria-label="Sort listings"
      value={value || ''}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">Newest first</option>
      <option value="low">Lowest price</option>
      <option value="high">Highest price</option>
    </select>
  )
}

export function Skeletons() {
  return (
    <div className="listings-grid" role="status" aria-label="Loading listings">
      {[1, 2, 3, 4].map((n) => (
        <div className="skeleton" key={n} />
      ))}
    </div>
  )
}
