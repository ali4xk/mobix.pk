import axios from 'axios'

const baseURL = import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? 'http://localhost:5000/api' : 'https://mobix-pk.onrender.com/api')

export default axios.create({ baseURL, timeout: 60000 })
