import './TrustBar.css'

const TRUST_ITEMS = [
  { icon: 'ti-map-pin', title: 'Local search', sub: 'Filter by city' },
  { icon: 'ti-rosette', title: 'Five conditions', sub: 'Selected by sellers' },
  { icon: 'ti-message', title: 'Direct chat', sub: 'Ask before you buy' },
  { icon: 'ti-camera', title: 'Listing photos', sub: 'At least two per ad' },
]

export default function TrustBar() {
  return (
    <section className="trustbar">
      <div className="trustbar-inner">
        {TRUST_ITEMS.map(item => (
          <div key={item.title} className="trust-item">
            <div className="trust-icon-wrap">
              <i className={`ti ${item.icon}`} />
            </div>
            <div>
              <div className="trust-title">{item.title}</div>
              <div className="trust-sub">{item.sub}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
