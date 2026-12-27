import { createContext, useContext, useState, useEffect } from 'react'

const Saved = createContext(null)
const key = 'mobix.saved.v1'

function read() {
  try {
    const ids = JSON.parse(localStorage.getItem(key))
    return Array.isArray(ids) ? [...new Set(ids.filter((id) => Number.isInteger(id) && id > 0))] : []
  } catch {
    return []
  }
}

export function SavedProvider({ children }) {
  const [ids, setIds] = useState(read)
  const [warning, setWarning] = useState('')
  useEffect(() => {
    function sync(event) {
      if (!event.key || event.key === key) setIds(read())
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  function update(next) {
    setIds(next)
    try {
      localStorage.setItem(key, JSON.stringify(next))
      setWarning('')
    } catch {
      setWarning('Browser storage unavailable. Saves will last for this visit only.')
    }
  }
  return (
    <Saved.Provider value={{ ids, update }}>
      {warning && <p role="status">{warning}</p>}
      {children}
    </Saved.Provider>
  )
}

export function useSaved() {
  return useContext(Saved)
}

export function SaveButton({ listing }) {
  const { ids, update } = useSaved()
  const saved = ids.includes(listing.id)
  return (
    <button
      className="save-heart"
      aria-label={'Save ' + listing.title}
      aria-pressed={saved}
      onClick={() => update(saved ? ids.filter((id) => id !== listing.id) : [listing.id, ...ids])}
    >
      <i aria-hidden="true" className={saved ? 'ti ti-heart-filled' : 'ti ti-heart'} />
    </button>
  )
}
