import { useEffect, useState, useRef } from 'react'
import { useParams, Link } from 'react-router-dom'
import api from '../api'
import { useAuth } from '../context/AuthContext'
import './Messages.css'

export default function Messages() {
  const { listingId, userId } = useParams()
  const { user } = useAuth()
  const [details, setDetails] = useState(null)
  const [conversations, setConversations] = useState([])
  const [messages, setMessages] = useState([])
  const [newMessage, setNewMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshFailed, setRefreshFailed] = useState(false)
  const [sending, setSending] = useState(false)
  const bottomRef = useRef(null)

  const current = conversations.find(
    (c) => String(c.listing_id) === listingId && String(c.other_user_id) === userId,
  )
  useEffect(() => {
    if (!listingId || current) return
    const controller = new AbortController()
    api
      .get('/listings/' + listingId, { signal: controller.signal })
      .then(({ data }) => {
        if (String(data.seller_id) === userId) setDetails(data)
      })
      .catch(() => {
        if (!controller.signal.aborted) setError('Unable to load listing details.')
      })
    return () => controller.abort()
  }, [listingId, userId, Boolean(current)])
  const name = current?.other_user_name || details?.seller_name || 'Seller'
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    let busy = false
    async function refresh() {
      if (busy || document.hidden) return
      busy = true
      try {
        const options = { private: true, signal }
        const [inbox, thread] = await Promise.all([
          api.get('/messages/conversations', options),
          listingId && userId ? api.get(`/messages/${listingId}/${userId}`, options) : null,
        ])
        if (signal.aborted) return
        setRefreshFailed(false)
        setConversations(inbox.data.conversations)
        if (thread) setMessages(thread.data.messages)
      } catch {
        if (!signal.aborted) setRefreshFailed(true)
      } finally {
        if (!signal.aborted) setLoading(false)
        busy = false
      }
    }
    refresh()
    const timer = setInterval(refresh, 10000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      controller.abort()
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [listingId, userId, revision])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

  const handleSend = async (e) => {
    e.preventDefault()
    if (!newMessage.trim()) return
    setError('')
    setSending(true)
    try {
      await api.post(
        '/messages',
        {
          receiver_id: parseInt(userId),
          listing_id: parseInt(listingId),
          content: newMessage.trim(),
        },
        { private: true },
      )
      setNewMessage('')
      setRevision((n) => n + 1)
    } catch (err) {
      setError(err.response?.data?.error || 'Unable to connect. Please try again.')
    } finally {
      setSending(false)
    }
  }

  const formatTime = (dt) => {
    const d = new Date(dt)
    return d.toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit' })
  }

  const formatDate = (dt) => {
    const d = new Date(dt)
    return d.toLocaleDateString('en-PK', { day: 'numeric', month: 'short' })
  }

  if (!user) return null

  return (
    <div className="messages-page">
      {refreshFailed && <p role="alert">Could not refresh messages. Retrying automatically.</p>}
      {error && <p role="alert">{error}</p>}
      <div className={listingId ? 'messages-inner has-thread' : 'messages-inner'}>
        <aside className="conversations-panel">
          <div className="conversations-header">
            <h2 className="conversations-title">Messages</h2>
          </div>

          {loading ? (
            <div className="conv-loading">
              <i aria-hidden="true" className="ti ti-loader-2 spin" />
            </div>
          ) : conversations.length === 0 ? (
            <div className="conv-empty">
              <i aria-hidden="true" className="ti ti-message-off" />
              <p>No conversations yet</p>
            </div>
          ) : (
            conversations.map((conv) => (
              <Link
                key={`${conv.listing_id}-${conv.other_user_id}`}
                to={`/messages/${conv.listing_id}/${conv.other_user_id}`}
                className={`conv-item ${listingId == conv.listing_id && userId == conv.other_user_id ? 'active' : ''}`}
              >
                <div className="conv-avatar">{conv.other_user_name?.charAt(0).toUpperCase()}</div>
                <div className="conv-info">
                  <div className="conv-name">{conv.other_user_name}</div>
                  <div className="conv-listing">{conv.listing_title}</div>
                  <div className="conv-last">{conv.last_message}</div>
                </div>
                <div className="conv-time">{formatDate(conv.created_at)}</div>
              </Link>
            ))
          )}
        </aside>

        <main className="thread-panel">
          {!listingId ? (
            <div className="thread-empty">
              <i aria-hidden="true" className="ti ti-message" />
              <p>Select a conversation to start chatting</p>
            </div>
          ) : (
            <>
              <div className="thread-header">
                <Link to="/messages" className="inbox-link">
                  Inbox
                </Link>
                <div className="thread-header-info">
                  <div className="thread-avatar">{name.charAt(0).toUpperCase()}</div>
                  <div>
                    <div className="thread-name">{name}</div>
                    <div className="thread-listing">
                      {current?.listing_title || details?.title || `Listing #${listingId}`}
                    </div>
                  </div>
                </div>
                <Link to={`/listing/${listingId}`} className="thread-view-listing">
                  <i aria-hidden="true" className="ti ti-external-link" /> View listing
                </Link>
              </div>

              <div className="thread-messages">
                {messages.length === 0 ? (
                  <div className="thread-empty-msg">
                    <p>No messages yet. Say hello!</p>
                  </div>
                ) : (
                  messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`message-bubble ${String(msg.sender_id) === String(user.id) ? 'sent' : 'received'}`}
                    >
                      <div className="bubble-content">{msg.content}</div>
                      <div className="bubble-time">{formatTime(msg.created_at)}</div>
                    </div>
                  ))
                )}
                <div ref={bottomRef} />
              </div>

              <form className="thread-input" onSubmit={handleSend}>
                <input
                  aria-label="Message"
                  className="message-input"
                  type="text"
                  maxLength={2000}
                  placeholder="Type a message..."
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  disabled={sending}
                />
                <button
                  aria-label="Send message"
                  className="send-btn"
                  type="submit"
                  disabled={sending || !newMessage.trim()}
                >
                  {sending ? <i aria-hidden="true" className="ti ti-loader-2 spin" /> : <i aria-hidden="true" className="ti ti-send" />}
                </button>
              </form>
            </>
          )}
        </main>
      </div>
    </div>
  )
}
