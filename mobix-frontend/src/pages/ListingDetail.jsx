import { SaveButton } from '../context/Saved'
import { Link } from 'react-router-dom'
import { categories, formatPrice, conditionColor } from '../catalog'
import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../api'
import { useAuth } from '../context/AuthContext'
import './ListingDetail.css'

export default function ListingDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [listing, setListing] = useState(null)
  const [error, setError] = useState('')
  const [activeImg, setActiveImg] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    setLoading(true)
    setListing(null)
    setActiveImg(0)
    api
      .get('/listings/' + id, { signal })
      .then((res) => {
        if (!signal.aborted) setListing(res.data)
      })
      .catch((err) => {
        if (!signal.aborted)
          setError(
            err.response?.status === 404
              ? 'Listing not found.'
              : 'Could not load this listing. Please refresh.',
          )
      })
      .finally(() => {
        if (!signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [id])

  const handleContact = () => {
    if (!user) {
      navigate('/login', { state: { from: '/listing/' + id } })
      return
    }
    navigate(`/messages/${listing.id}/${listing.seller_id}`)
  }

  if (loading)
    return (
      <div className="detail-loading">
        <i aria-hidden="true" className="ti ti-loader-2 spin" /> Loading listing...
      </div>
    )

  if (!listing) return <div className="detail-loading">{error}</div>

  return (
    <div className="detail-page">
      <nav className="crumbs">
        <Link to="/browse">Browse</Link> /{' '}
        <Link to={'/browse?category=' + listing.category}>{categories[listing.category]}</Link>
      </nav>
      <div className="detail-inner">
        <div className="detail-left">
          <div className="main-img-wrap">
            <SaveButton listing={listing} />
            {listing.images && listing.images.length > 0 ? (
              <img src={listing.images[activeImg]} alt={listing.title} className="main-img" />
            ) : (
              <div className="main-img-placeholder">
                <i aria-hidden="true" className="ti ti-device-mobile" />
              </div>
            )}
          </div>

          {listing.images && listing.images.length > 1 && (
            <div className="thumbnails">
              {listing.images.map((img, i) => (
                <button
                  key={img}
                  className={i === activeImg ? 'thumb active' : 'thumb'}
                  aria-label={'Photo ' + (i + 1)}
                  aria-pressed={i === activeImg}
                  onClick={() => setActiveImg(i)}
                >
                  <img src={img} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="detail-right">
          <div className="detail-category">{categories[listing.category] || listing.category}</div>
          <h1 className="detail-title">{listing.title}</h1>

          <div className="detail-price">{formatPrice(listing.price)}</div>

          <div className="detail-badges">
            <span
              className="badge-condition"
              style={{
                color: conditionColor[listing.condition],
                borderColor: conditionColor[listing.condition],
              }}
            >
              {listing.condition}
            </span>
            <span className="badge-city">
              <i aria-hidden="true" className="ti ti-map-pin" /> {listing.city}
            </span>
            <span className="badge-city">
              <i aria-hidden="true" className="ti ti-tag" /> {listing.brand}
            </span>
          </div>

          {listing.seller_name && (
            <p className="seller-name">
              <i aria-hidden="true" className="ti ti-user-circle" /> Listed by {listing.seller_name}
            </p>
          )}
          {listing.status === 'sold' && <p>This item has sold.</p>}
          {listing.status === 'active' && user && String(user.id) !== String(listing.seller_id) && (
            <button className="contact-btn" onClick={handleContact}>
              <i aria-hidden="true" className="ti ti-message" />
              Contact seller
            </button>
          )}

          {listing.status === 'active' && !user && (
            <button className="contact-btn" onClick={handleContact}>
              <i aria-hidden="true" className="ti ti-message" />
              Login to contact seller
            </button>
          )}

          {user && String(user.id) === String(listing.seller_id) && (
            <div className="own-listing-note">
              <i aria-hidden="true" className="ti ti-info-circle" /> This is your listing ·{' '}
              <Link to={`/listing/${listing.id}/edit`}>Edit</Link>
            </div>
          )}
          <div className="detail-section">
            <div className="detail-section-title">About this listing</div>
            <p className="detail-description">{listing.description || 'No description provided.'}</p>
          </div>

          <div className="detail-section">
            <div className="detail-section-title">Details</div>
            <div className="detail-specs">
              <div className="spec-row">
                <span className="spec-label">Brand</span>
                <span className="spec-value">{listing.brand}</span>
              </div>
              <div className="spec-row">
                <span className="spec-label">Model</span>
                <span className="spec-value">{listing.model}</span>
              </div>
              <div className="spec-row">
                <span className="spec-label">Condition</span>
                <span className="spec-value" style={{ color: conditionColor[listing.condition] }}>
                  {listing.condition}
                </span>
              </div>
              <div className="spec-row">
                <span className="spec-label">City</span>
                <span className="spec-value">{listing.city}</span>
              </div>
              <div className="spec-row">
                <span className="spec-label">Listed</span>
                <span className="spec-value">
                  {new Date(listing.created_at).toLocaleDateString('en-PK', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
