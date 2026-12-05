import { useEffect, useState } from 'react'
import api from '../services/api'
import FilterBar from '../components/FilterBar'
import SearchBar from '../components/SearchBar'
import RequestTable from '../components/RequestTable'
import Pagination from '../components/Pagination'
import LoadingSpinner from '../components/LoadingSpinner'

export default function RequestHistory() {
  const [filters, setFilters] = useState({ status: 'All', document: 'All', date_filter: 'All', date_from: '', date_to: '', search: '', sort: 'newest' })
  const [data, setData] = useState(null)
  const [page, setPage] = useState(1)
  useEffect(() => {
    setData(null)
    const params = { ...filters, page, page_size: 10 }
    if (!params.date_from) delete params.date_from
    if (!params.date_to) delete params.date_to
    api.get('/api/requests/history', { params }).then(r => setData(r.data)).catch(() => setData({ items: [], pages: 1 }))
  }, [filters, page])
  const quickFilters = ['All', 'Pending', 'Processing', 'Released']
  return <>
    <div className="page-heading request-history-heading"><div><p className="eyebrow">Your Records</p><h1>Request History</h1><p className="heading-caption">Review your submissions and follow each request’s progress.</p></div></div>
    <div className="panel request-history-panel">
      <div className="quick-filters" role="group" aria-label="Quick filter request history">
        {quickFilters.map(value => <button key={value} type="button" className={filters.status === value ? 'quick-filter active' : 'quick-filter'} aria-pressed={filters.status === value} onClick={() => { setFilters({ ...filters, status: value }); setPage(1) }}>{value}</button>)}
      </div>
      <div className="history-tools"><SearchBar value={filters.search} onChange={v => { setFilters({ ...filters, search: v }); setPage(1) }} /><select value={filters.sort} onChange={e => { setFilters({ ...filters, sort: e.target.value }); setPage(1) }} aria-label="Sort requests"><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="request_asc">Request ID ascending</option><option value="request_desc">Request ID descending</option><option value="release_asc">Release date ascending</option><option value="release_desc">Release date descending</option></select></div>
      <FilterBar filters={filters} setFilters={next => { setFilters(next); setPage(1) }} />
      {!data ? <LoadingSpinner /> : <><RequestTable items={data.items} /><Pagination page={page} pages={data.pages} onPage={setPage} /></>}
    </div>
  </>
}
