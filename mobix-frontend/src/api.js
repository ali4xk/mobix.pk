import axios from 'axios'

const baseURL = import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? 'http://localhost:5000/api' : 'https://mobix-pk.onrender.com/api')

const api = axios.create({ baseURL, timeout: 60000 })
export const tokenKey = 'mobix_token'

api.interceptors.request.use(config => {
  if (config.private) {
    const token = localStorage.getItem(tokenKey)
    if (token) config.headers.Authorization = 'Bearer ' + token
  }
  return config
}, undefined, { synchronous: true })

api.interceptors.response.use(response => response, error => {
  const token = localStorage.getItem(tokenKey)
  if (error.response?.status === 401 && error.config?.private &&
      token && error.config.headers.Authorization === 'Bearer ' + token) {
    localStorage.removeItem(tokenKey)
    window.dispatchEvent(new Event('mobix-expired'))
  }
  return Promise.reject(error)
})

export default api
