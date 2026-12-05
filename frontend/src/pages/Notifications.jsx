import { useEffect, useState } from 'react'
import api from '../services/api'

export default function Notifications() {
  const [data, setData] = useState({ items: [], unread_count: 0 })
  const [loading, setLoading] = useState(true)
  const [markingAll, setMarkingAll] = useState(false)
  const load = () => api.get('/api/notifications')
    .then(r => setData(r.data))
    .finally(() => setLoading(false))
  useEffect(() => { load() }, [])
  const markAll = () => {
    setMarkingAll(true)
    api.patch('/api/notifications/read-all')
      .then(load)
      .finally(() => setMarkingAll(false))
  }
  const markOne = id => {
    if (!data.items.find(n => n.id === id)?.is_read) {
      api.patch(`/api/notifications/${id}/read`).then(load)
    }
  }
  const unreadCount = data.unread_count || 0

  return (
    <>
      <div className="page-heading notification-heading">
        <div>
          <p className="eyebrow">{unreadCount} unread</p>
          <h1>Notifications</h1>
          <p className="heading-caption">Updates about your document requests appear here.</p>
        </div>
        <button
          className="notification-mark-all"
          disabled={!unreadCount || markingAll}
          onClick={markAll}
        >
          {markingAll ? 'Marking...' : 'Mark all as read'}
        </button>
      </div>

      <section className="panel notification-list" aria-live="polite">
        {loading ? (
          <div className="notification-loading">Loading notifications...</div>
        ) : data.items.length ? (
          data.items.map(notification => (
            <button
              key={notification.id}
              type="button"
              className={notification.is_read ? 'notification-row' : 'notification-row unread'}
              onClick={() => markOne(notification.id)}
            >
              <strong>{notification.title}</strong>
              <p>{notification.message}</p>
              <small>{new Date(notification.created_at).toLocaleString()}</small>
            </button>
          ))
        ) : (
          <div className="empty-state">
            <strong>You’re all caught up</strong>
            <p>New request updates will show here.</p>
          </div>
        )}
      </section>
    </>
  )
}
