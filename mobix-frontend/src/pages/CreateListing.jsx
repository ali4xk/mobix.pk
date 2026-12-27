import { formatPrice, categories, CONDITIONS, CONDITION_DESC, CITIES } from '../catalog'
import { useRef, useState, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import api from '../api'
import { useAuth } from '../context/AuthContext'
import './CreateListing.css'

const CATEGORIES = Object.keys(categories)

export default function CreateListing() {
  const preview = useRef(null)
  const [cover, setCover] = useState('')
  const { id } = useParams()
  const [loaded, setLoaded] = useState(null)
  const { user } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    title: '',
    brand: '',
    model: '',
    price: '',
    condition: '',
    category: '',
    city: '',
    description: '',
  })
  const [images, setImages] = useState([])
  const [previews, setPreviews] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!user || !id) return
    const controller = new AbortController()
    const { signal } = controller
    api
      .get('/listings/' + id, { signal })
      .then(({ data }) => {
        if (signal.aborted) return
        if (String(data.seller_id) !== String(user.id)) {
          setError('Only the seller can edit this listing.')
          return
        }
        setForm((fields) => Object.fromEntries(Object.keys(fields).map((key) => [key, data[key] ?? ''])))
        setCover(data.images?.[0] || '')
        setLoaded(id)
      })
      .catch(() => {
        if (!signal.aborted) setError('Unable to open this listing.')
      })
    return () => controller.abort()
  }, [user, id])

  useEffect(() => {
    const urls = images.map((file) => URL.createObjectURL(file))
    setPreviews(urls)
    return () => urls.forEach((url) => URL.revokeObjectURL(url))
  }, [images])

  if (id && loaded !== id) return <p className="empty">{error || 'Loading listing…'}</p>

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }))

  const handleImages = (e) => {
    const files = Array.from(e.target.files)
    e.target.value = ''
    if (images.length + files.length > 8) return setError('Choose up to 8 photos.')
    if (
      files.some(
        (file) =>
          !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024,
      )
    ) {
      setError('Choose JPEG, PNG or WebP photos up to 5 MB each.')
      return
    }
    setError('')
    setImages((old) => [...old, ...files])
  }

  const removeImage = (index) => {
    setImages((imgs) => imgs.filter((_, i) => i !== index))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!id && images.length < 2) {
      setError('Please upload at least 2 images')
      return
    }

    setLoading(true)
    try {
      if (id) {
        await api.put('/listings/' + id, form, { private: true })
        navigate('/listing/' + id)
        return
      }
      const formData = new FormData()
      Object.entries(form).forEach(([k, v]) => formData.append(k, v))
      images.forEach((img) => formData.append('images', img))

      const res = await api.post('/listings', formData, { private: true, timeout: 180000 })
      navigate(`/listing/${res.data.listing_id}`)
    } catch (err) {
      setError(err.response?.data?.error || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="create-page">
      <div className="create-inner">
        <div className="create-header">
          <h1 className="create-title">{id ? 'Edit listing' : 'Post a listing'}</h1>
          <p className="create-sub">Fill in the details about your device</p>
        </div>

        <form className="create-form" onSubmit={handleSubmit}>
          <div className="form-section">
            <div className="form-section-title">
              <i aria-hidden="true" className="ti ti-device-mobile" /> Basic information
            </div>
            <div className="form-grid">
              <div className="form-group">
                <label className="form-label" htmlFor="field-category">
                  Category
                </label>
                <select
                  className="form-input"
                  name="category"
                  id="field-category"
                  value={form.category}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select category</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {categories[c]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="field-city">
                  City
                </label>
                <select
                  className="form-input"
                  name="city"
                  id="field-city"
                  value={form.city}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select city</option>
                  {CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group full">
                <label className="form-label" htmlFor="field-title">
                  Listing title
                </label>
                <input
                  className="form-input"
                  type="text"
                  name="title"
                  id="field-title"
                  placeholder="e.g. iPhone 13 Pro 256GB Sierra Blue"
                  value={form.title}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="field-brand">
                  Brand
                </label>
                <input
                  className="form-input"
                  type="text"
                  name="brand"
                  id="field-brand"
                  placeholder="e.g. Apple"
                  value={form.brand}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="field-model">
                  Model
                </label>
                <input
                  className="form-input"
                  type="text"
                  name="model"
                  id="field-model"
                  placeholder="e.g. iPhone 13 Pro"
                  value={form.model}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="field-price">
                  Price (PKR)
                </label>
                <input
                  className="form-input"
                  type="number"
                  min="1"
                  step="1"
                  name="price"
                  id="field-price"
                  placeholder="e.g. 120000"
                  value={form.price}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="field-condition">
                  Condition
                </label>
                <select
                  className="form-input"
                  name="condition"
                  id="field-condition"
                  value={form.condition}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select condition</option>
                  {CONDITIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              {form.condition && (
                <div className="condition-hint full">
                  <i aria-hidden="true" className="ti ti-info-circle" />
                  {CONDITION_DESC[form.condition]}
                </div>
              )}

              <div className="form-group full">
                <label className="form-label" htmlFor="field-description">
                  Description
                </label>
                <textarea
                  className="form-input form-textarea"
                  name="description"
                  id="field-description"
                  placeholder="Describe the condition, accessories included, reason for selling..."
                  value={form.description}
                  onChange={handleChange}
                  rows={4}
                />
              </div>
            </div>
          </div>

          {id ? (
            <p>Existing photos will be kept.</p>
          ) : (
            <div className="form-section">
              <div className="form-section-title">
                <i aria-hidden="true" className="ti ti-photo" /> Photos
              </div>
              <p className="form-section-sub">
                Upload at least 2 clear photos. First photo will be the cover image.
              </p>

              <div className="image-upload-area">
                <i aria-hidden="true" className="ti ti-camera-plus" />
                <span>Choose photos</span>
                <span className="upload-hint">
                  2–8 JPEG, PNG or WebP photos, up to 5 MB and 20 MP each
                </span>
                <input
                  id="img-input"
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  aria-label="Choose photos"
                  onChange={handleImages}
                />
              </div>

              {previews.length > 0 && (
                <div className="preview-grid">
                  {previews.map((src, i) => (
                    <div key={i} className="preview-wrap">
                      <img src={src} alt="" className="preview-img" />
                      {i === 0 && <div className="preview-cover">Cover</div>}
                      <button
                        type="button"
                        aria-label={`Remove photo ${i + 1}`}
                        className="preview-remove"
                        onClick={() => removeImage(i)}
                      >
                        <i aria-hidden="true" className="ti ti-x" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {error && (
            <div className="create-error" role="alert">
              {error}
            </div>
          )}
          <button
            type="button"
            className="preview-listing"
            disabled={loading}
            onClick={(e) => {
              if (!e.currentTarget.form.reportValidity()) return
              setError('')
              preview.current.showModal()
            }}
          >
            <i aria-hidden="true" className="ti ti-eye" /> Preview listing
          </button>
          <dialog className="draft-preview" aria-label="Listing preview" ref={preview}>
            <div className="draft-head">
              Listing preview
              <button type="button" aria-label="Close preview" onClick={() => preview.current.close()}>
                <i aria-hidden="true" className="ti ti-x" />
              </button>
            </div>
            {previews[0] || cover ? (
              <img src={previews[0] || cover} alt="Cover" />
            ) : (
              <p>Add a cover photo before posting.</p>
            )}
            <h2>{form.title}</h2>
            <strong>{formatPrice(form.price)}</strong>
            <p>
              {form.brand} · {form.model} · {form.condition} · {form.city}
            </p>
            <p>{form.description}</p>
            <button type="button" className="preview-listing" onClick={() => preview.current.close()}>
              Back to form
            </button>
          </dialog>
          <button className="submit-btn" type="submit" disabled={loading}>
            {loading ? (
              <>
                <i aria-hidden="true" className="ti ti-loader-2 spin" /> {id ? 'Saving…' : 'Uploading images and posting…'}
              </>
            ) : (
              <>
                <i aria-hidden="true" className="ti ti-check" /> {id ? 'Save changes' : 'Post listing'}
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  )
}
