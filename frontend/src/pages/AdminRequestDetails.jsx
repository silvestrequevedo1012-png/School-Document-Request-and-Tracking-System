import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import api from '../services/api'
import StatusBadge from '../components/StatusBadge'
import RequestTimeline from '../components/RequestTimeline'
import RequestReasonModal from '../components/RequestReasonModal'
import ReleaseDateModal from '../components/ReleaseDateModal'
import ConfirmModal from '../components/ConfirmModal'
import LoadingSpinner from '../components/LoadingSpinner'
import { useAuth } from '../context/AuthContext'

export default function AdminRequestDetails() {
  const { requestId } = useParams()
  const { user } = useAuth()
  const canManageRequests = user?.role === 'Registrar'
  const [request, setRequest] = useState(null)
  const [modal, setModal] = useState('')
  const [acting, setActing] = useState(false)
  const actionInProgress = useRef(false)
  const load = () => api.get(`/api/requests/${requestId}`).then(r => setRequest(r.data))
  useEffect(() => { load() }, [requestId])
  const action = async ({ method, url, body }) => {
    if (actionInProgress.current) return
    actionInProgress.current = true
    setActing(true)
    try {
      await api({ method, url: url(), data: body })
      setModal('')
      await load()
    } catch (err) { alert(err.response?.data?.detail || 'Action failed') }
    finally {
      actionInProgress.current = false
      setActing(false)
    }
  }
  if (!request) return <LoadingSpinner />
  const claimStatus = request.status === 'Released'
    ? 'Claimed'
    : request.status === 'Ready for Claim' ? 'Unclaimed' : 'Not ready for claim'
  return <><div className="page-heading"><div><p className="eyebrow">Request Management</p><h1>{request.request_id}</h1></div><StatusBadge status={request.status} /></div><div className="details-grid"><section className="panel details"><h2>Request Information</h2><dl><dt>Requester</dt><dd>{request.requester_name}</dd><dt>Document</dt><dd>{request.document_type}</dd><dt>Purpose</dt><dd>{request.purpose}</dd><dt>Copies</dt><dd>{request.number_of_copies}</dd><dt>Claim Status</dt><dd>{claimStatus}</dd><dt>Preferred Release Date</dt><dd>{request.preferred_release_date ? new Date(`${request.preferred_release_date}T00:00:00`).toLocaleDateString() : 'Not specified'}</dd><dt>Confirmed Release Date</dt><dd>{request.release_date || 'Not set'}</dd></dl>{canManageRequests && <div className="action-grid">
    {request.status === 'Pending' && <button className="primary-button" disabled={acting} onClick={() => action({ method:'post', url:()=>`/api/admin/requests/${requestId}/process` })}>Process</button>}
    {request.status === 'Processing' && <button className="secondary-button" disabled={acting} onClick={() => action({ method:'post', url:()=>`/api/admin/requests/${requestId}/hold` })}>Hold</button>}
    {request.status === 'On Hold' && <button className="primary-button" disabled={acting} onClick={() => action({ method:'post', url:()=>`/api/admin/requests/${requestId}/resume` })}>Resume</button>}
    {['Pending','Processing','On Hold'].includes(request.status) && <button className="danger-button" disabled={acting} onClick={() => setModal('reject')}>Reject</button>}
    {['Pending','Processing','On Hold'].includes(request.status) && <button className="danger-button" disabled={acting} onClick={() => setModal('cancel')}>Cancel</button>}
    {['Processing','On Hold','Ready for Claim'].includes(request.status) && <button className="secondary-button" disabled={acting} onClick={() => setModal('date')}>Set Release Date</button>}
    {request.status === 'Processing' && request.release_date && <button className="primary-button" disabled={acting} onClick={() => action({ method:'post', url:()=>`/api/admin/requests/${requestId}/ready` })}>Ready for Claim</button>}
    {request.status === 'Ready for Claim' && <button className="primary-button" disabled={acting} onClick={() => setModal('release')}>Release Document</button>}
  </div>}</section><section className="panel"><h2>Status Timeline</h2><RequestTimeline history={request.status_history} request={request} /></section></div>
  <RequestReasonModal open={modal === 'reject'} disabled={acting} title="Reject Request" reasonLabel="Rejection reason" confirmLabel="Reject" onClose={() => setModal('')} onConfirm={reason => action({ method:'post', url:()=>`/api/admin/requests/${requestId}/reject`, body:{reason} })} />
  <ReleaseDateModal open={modal === 'date'} disabled={acting} value={request.release_date || ''} onClose={() => setModal('')} onConfirm={release_date => action({ method:'patch', url:()=>`/api/admin/requests/${requestId}/release-date`, body:{release_date} })} />
  <ConfirmModal open={modal === 'release'} disabled={acting} title="Release Document" message="Mark this document as released?" confirmLabel="Release" onClose={() => setModal('')} onConfirm={() => action({ method:'post', url:()=>`/api/admin/requests/${requestId}/release` })} />
  <RequestReasonModal open={modal === 'cancel'} disabled={acting} title="Cancel Request" reasonLabel="Cancellation reason" confirmLabel="Cancel Request" onClose={() => setModal('')} onConfirm={reason => action({ method:'post', url:()=>`/api/admin/requests/${requestId}/cancel`, body:{reason} })} />
  </>
}
