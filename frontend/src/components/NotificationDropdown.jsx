import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api'

export default function NotificationDropdown() {
  const [open, setOpen] = useState(false)
  const [data, setData] = useState({ items: [], unread_count: 0 })
  const menuRef = useRef(null)
  useEffect(() => { if (localStorage.getItem('token')) api.get('/api/notifications').then(r => setData(r.data)).catch(() => {}) }, [])
  useEffect(() => {
    if (!open) return
    const closeOnOutsideClick = event => {
      if (!menuRef.current?.contains(event.target)) setOpen(false)
    }
    const closeOnEscape = event => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', closeOnOutsideClick)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])
  const unreadCount = data.unread_count || 0
  return (
    <div className="notification-wrap" ref={menuRef}>
      <button className="bell-button" aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : 'Notifications'} aria-expanded={open} onClick={() => setOpen(!open)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></svg>{unreadCount > 0 && <b aria-hidden="true" />}</button>
      {open && <div className="notification-menu" role="dialog" aria-label="Recent notifications">
        <h2>Notifications</h2>
        {data.items.length
          ? data.items.slice(0, 5).map(n => <div className={n.is_read ? '' : 'unread'} key={n.id}><strong>{n.title}</strong><p>{n.message}</p></div>)
          : <p className="notification-empty">You’re all caught up.</p>}
        <Link to="/notifications" onClick={() => setOpen(false)}>View all notifications</Link>
      </div>}
    </div>
  )
}
