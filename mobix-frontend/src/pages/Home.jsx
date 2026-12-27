import { Link, useSearchParams } from 'react-router-dom'
import Hero from '../components/Hero'
import ListingCard, { Sort, Skeletons } from '../components/ListingCard'
import useListings from '../useListings'
import { useSaved } from '../context/Saved'
import { categories } from '../catalog'
import './Home.css'

const quick = [
  ['', 'All', 'layout-grid'],
  ['mobile', 'Phones', 'device-mobile'],
  ['accessory', 'Accessories', 'headphones'],
  ['laptop', 'Laptops', 'device-laptop'],
  ['audio', 'Audio', 'wave-sine'],
]
const others = Object.entries(categories).filter(([key]) => !quick.some(([id]) => key === id))

export default function Home() {
  const [params, change] = useSearchParams()
  const category = params.get('category') || ''
  const city = params.get('city') || ''
  const sort = params.get('sort') || ''
  const query = new URLSearchParams({ category, city, sort, per_page: 8 })
  const { listings, loading, error, retry, total } = useListings(query.toString())
  function set(key, value) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    change(next, { replace: true })
  }
  const extra = others.some(([id]) => id === category)
  return (
    <main>
      <Hero category={category} city={city} onCity={(v) => set('city', v)} sort={sort} />
      <div className="home-inner">
        <div className="category-tabs" role="group" aria-label="Categories">
          {quick.map(([id, name, icon]) => (
            <button
              key={id}
              className="cat-tab"
              aria-pressed={id === category}
              onClick={() => set('category', id)}
            >
              <i aria-hidden="true" className={'ti ti-' + icon} /> {name}
            </button>
          ))}
          <select
            className={'cat-tab' + (extra ? ' selected' : '')}
            value={extra ? category : ''}
            aria-label="More categories"
            onChange={(e) => set('category', e.target.value)}
          >
            <option value="">More</option>
            {others.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <div className="section-header">
          <h2>
            {Object.hasOwn(categories, category)
              ? categories[category]
              : sort
                ? 'Listings'
                : 'Latest listings'}
            {city && ' in ' + city}
          </h2>
          <Sort value={sort} onChange={(v) => set('sort', v)} />
        </div>
        {loading ? (
          <Skeletons />
        ) : error ? (
          <div className="empty" role="alert">
            {error}{' '}
            <button className="cat-tab" onClick={retry}>
              Retry
            </button>
          </div>
        ) : !listings.length ? (
          <div className="empty">
            <i aria-hidden="true" className="ti ti-inbox" />
            <p>No listings here yet.</p>
            {category || city ? (
              <Link to="/">Clear filters</Link>
            ) : (
              <Link to="/create-listing">Post the first listing</Link>
            )}
          </div>
        ) : (
          <>
            <div className="listings-grid">
              {listings.map((l) => (
                <ListingCard listing={l} key={l.id} />
              ))}
            </div>
            {total > listings.length && (
              <Link className="all-results" to={'/browse?' + params}>
                See all {total} listings <i aria-hidden="true" className="ti ti-arrow-right" />
              </Link>
            )}
          </>
        )}
      </div>
    </main>
  )
}

export function Saved() {
  const { ids, update } = useSaved()
  const [params, change] = useSearchParams()
  const pages = Math.ceil(ids.length / 50)
  const page = Math.max(1, Math.min(pages, parseInt(params.get('page'), 10) || 1))
  const group = ids.slice((page - 1) * 50, page * 50)
  const { listings, loading, retry, error } = useListings(
    group.length ? 'ids=' + group.join(',') + '&per_page=50' : null,
  )
  const visible = group.map((id) => listings.find((l) => l.id === id)).filter(Boolean)
  return (
    <main className="home-inner">
      <h1>Saved listings</h1>
      <p className="device-note">Saved in this browser on this device.</p>
      {!ids.length ? (
        <div className="empty">
          <i aria-hidden="true" className="ti ti-heart" />
          <p>Tap a heart to save a listing here.</p>
          <Link to="/browse">Browse electronics</Link>
        </div>
      ) : loading ? (
        <Skeletons />
      ) : error ? (
        <button className="cat-tab" onClick={retry}>
          {error} Retry
        </button>
      ) : (
        <>
          {visible.length < group.length && (
            <button
              className="cat-tab"
              onClick={() =>
                update(ids.filter((id) => !group.includes(id) || visible.some((l) => l.id === id)))
              }
            >
              Remove {group.length - visible.length} unavailable listings
            </button>
          )}
          <div className="listings-grid">
            {visible.map((l) => (
              <ListingCard listing={l} key={l.id} />
            ))}
          </div>
        </>
      )}
      {pages > 1 && (
        <nav className="pager">
          <button disabled={page === 1} onClick={() => change({ page: page - 1 })}>
            Previous
          </button>
          {page} / {pages}
          <button disabled={page === pages} onClick={() => change({ page: page + 1 })}>
            Next
          </button>
        </nav>
      )}
    </main>
  )
}
