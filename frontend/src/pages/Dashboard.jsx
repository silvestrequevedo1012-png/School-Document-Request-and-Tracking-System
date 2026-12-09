import { useEffect, useState } from 'react'
import api from '../services/api'
import DashboardCard from '../components/DashboardCard'
import RequestTable from '../components/RequestTable'
import LoadingSpinner from '../components/LoadingSpinner'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Dashboard() {
  const [data, setData] = useState(null)
  const { user } = useAuth()
  useEffect(() => {
    const statuses = ['Pending', 'Processing', 'Released']
    Promise.all([
      api.get('/api/requests/history', { params: { page_size: 5 } }),
      ...statuses.map(status => api.get('/api/requests/history', { params: { status, page_size: 1 } })),
    ])
      .then(([recent, ...statusResponses]) => setData({
        ...recent.data,
        counts: Object.fromEntries(statuses.map((status, index) => [status, statusResponses[index].data.total])),
      }))
      .catch(() => setData({ items: [], total: 0, counts: {} }))
  }, [])
  if (!data) return <LoadingSpinner />
  const greeting = user?.last_login ? 'Welcome back' : 'Welcome'
  return <><div className="page-heading dashboard-heading"><div><p className="eyebrow">NEMSU Docs · Overview</p><h1>{greeting}, {user?.full_name?.split(' ')[0] || 'there'}</h1><p className="heading-caption">Track your document requests and stay up to date.</p></div><Link className="primary-button heading-action" to="/requests/new">＋ New request</Link></div><div className="cards-grid metrics-grid"><DashboardCard title="Total Requests" value={data.total} tone="navy" /><DashboardCard title="Pending Approval" value={data.counts.Pending || 0} tone="amber" /><DashboardCard title="Processing" value={data.counts.Processing || 0} tone="blue" /><DashboardCard title="Released" value={data.counts.Released || 0} tone="green" /></div><section className="panel"><div className="section-heading"><div><p className="eyebrow">Latest activity</p><h2>Recent Requests</h2></div><Link className="subtle-link" to="/requests">View all requests →</Link></div><RequestTable items={data.items} /></section></>
}
