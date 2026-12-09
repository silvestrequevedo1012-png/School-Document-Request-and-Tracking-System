import { useEffect, useState } from 'react'
import api from '../services/api'
import DashboardCard from '../components/DashboardCard'
import RequestTable from '../components/RequestTable'
import SearchBar from '../components/SearchBar'
import Pagination from '../components/Pagination'
import LoadingSpinner from '../components/LoadingSpinner'
import { useAuth } from '../context/AuthContext'

export default function AdminRequests() {
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('All')
  const [page, setPage] = useState(1)
  const [metrics, setMetrics] = useState(null)
  const [metricsError, setMetricsError] = useState('')
  useEffect(() => { setData(null); api.get('/api/admin/requests', { params: { search, status, page, page_size: 10 } }).then(r => setData(r.data)).catch(() => setData({ items: [], pages: 1 })) }, [search, status, page])
  useEffect(() => {
    let active = true
    const controller = new AbortController()
    Promise.all(['All', 'Pending', 'Processing', 'Ready for Claim', 'Released'].map(value => api.get('/api/admin/requests', {
      params: { status: value, page: 1, page_size: 1 },
      signal: controller.signal,
    })))
      .then(([all, pending, processing, unclaimed, claimed]) => {
        if (active) setMetrics({
          total: all.data.total,
          pending: pending.data.total,
          processing: processing.data.total,
          unclaimed: unclaimed.data.total,
          claimed: claimed.data.total,
        })
      })
      .catch(err => {
        if (active && err.code !== 'ERR_CANCELED') setMetricsError(err.response?.data?.detail || 'Could not load request summaries.')
      })
    return () => {
      active = false
      controller.abort()
    }
  }, [])
  const quickFilters = [
    { value: 'All', label: 'All' },
    { value: 'Pending', label: 'Pending' },
    { value: 'Processing', label: 'Processing' },
    { value: 'Ready for Claim', label: 'Unclaimed' },
    { value: 'Released', label: 'Claimed' },
  ]
  return <>
    <div className="page-heading"><div><p className="eyebrow">{user?.role === 'Administrator' ? 'Request Audit' : 'Registrar Queue'}</p><h1>All Requests</h1><p className="heading-caption">Review and manage document requests across the university.</p></div></div>
    <div className="cards-grid metrics-grid admin-request-metrics">
      <DashboardCard title="Total Requests" value={metrics?.total} tone="navy" />
      <DashboardCard title="Pending Approval" value={metrics?.pending} tone="amber" />
      <DashboardCard title="Processing" value={metrics?.processing} tone="blue" />
      <DashboardCard title="Unclaimed" value={metrics?.unclaimed} tone="amber" />
      <DashboardCard title="Claimed" value={metrics?.claimed} tone="green" />
    </div>
    {metricsError && <div className="alert error" role="alert">{metricsError}</div>}
    <section className="panel">
      <div className="quick-filters" role="group" aria-label="Quick filter requests">
        {quickFilters.map(({ value, label }) => <button key={value} type="button" className={status === value ? 'quick-filter active' : 'quick-filter'} aria-pressed={status === value} onClick={() => { setStatus(value); setPage(1) }}>{label}</button>)}
      </div>
      <div className="history-tools"><SearchBar value={search} onChange={value => { setSearch(value); setPage(1) }} placeholder="Search requester or request ID" /><select value={status} onChange={e => { setStatus(e.target.value); setPage(1) }} aria-label="Filter requests by status"><option value="All">All</option>{[['Pending', 'Pending'], ['Processing', 'Processing'], ['On Hold', 'On Hold'], ['Ready for Claim', 'Unclaimed'], ['Released', 'Claimed'], ['Cancelled', 'Cancelled'], ['Rejected', 'Rejected']].map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>
      {!data ? <LoadingSpinner /> : <><RequestTable items={data.items} admin /><Pagination page={page} pages={data.pages} onPage={setPage} /></>}
    </section>
  </>
}
