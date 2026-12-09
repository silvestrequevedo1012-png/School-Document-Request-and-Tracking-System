import { useEffect, useState } from 'react'
import api from '../services/api'
import SearchBar from '../components/SearchBar'
import { useAuth } from '../context/AuthContext'

const emptyRegistrar = { full_name: '', email: '', password: '' }

const loadUsers = async (search, signal) => {
  const { data } = await api.get('/api/admin/users', { params: { search }, signal })
  if (!Array.isArray(data)) throw new Error('The accounts response was not a list.')
  return data
}

export default function AdminUsers() {
  const { user: currentUser } = useAuth()
  const [users, setUsers] = useState([])
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [registrar, setRegistrar] = useState(emptyRegistrar)
  const [creating, setCreating] = useState(false)
  const [registrarModalOpen, setRegistrarModalOpen] = useState(false)
  const [registrarError, setRegistrarError] = useState('')
  const [updatingUserId, setUpdatingUserId] = useState(null)

  useEffect(() => {
    let active = true
    const controller = new AbortController()
    setLoading(true)
    setError('')
    loadUsers(search, controller.signal)
      .then(items => { if (active) setUsers(items) })
      .catch(err => {
        if (err.code === 'ERR_CANCELED') return
        if (active) setError(err.response?.data?.detail || err.message || 'Could not load accounts.')
      })
      .finally(() => { if (active) setLoading(false) })
    return () => {
      active = false
      controller.abort()
    }
  }, [search])

  const updateRole = async (userId, role) => {
    setError('')
    setMessage('')
    setUpdatingUserId(userId)
    try {
      const { data } = await api.patch(`/api/admin/users/${userId}/role`, { role })
      setUsers(items => items.map(item => item.id === userId ? data : item))
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not update the user role.')
    } finally {
      setUpdatingUserId(null)
    }
  }

  const createRegistrar = async event => {
    event.preventDefault()
    setRegistrarError('')
    setMessage('')
    setCreating(true)
    try {
      await api.post('/api/admin/users/registrars', registrar)
      setRegistrar(emptyRegistrar)
      setRegistrarModalOpen(false)
      setMessage('Registrar account created.')
      setUsers(await loadUsers())
    } catch (err) {
      setRegistrarError(err.response?.data?.detail || 'Could not create the registrar account.')
    } finally {
      setCreating(false)
    }
  }

  const deleteUser = async account => {
    if (!window.confirm(`Delete ${account.full_name}'s account? Their document requests and request history will also be deleted.`)) return
    setError('')
    setMessage('')
    try {
      await api.delete(`/api/admin/users/${account.id}`)
      setUsers(items => items.filter(item => item.id !== account.id))
      setMessage(`${account.full_name}'s account was deleted.`)
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not delete the account.')
    }
  }

  return <>
    <div className="page-heading"><div><p className="eyebrow">Accounts</p><h1>Users</h1><p className="heading-caption">Create registrar accounts and manage school access.</p></div></div>
    <section className="panel">
      <h2>Create registrar account</h2>
      <button className="primary-button" type="button" onClick={() => { setRegistrarError(''); setRegistrarModalOpen(true) }}>Create registrar</button>
    </section>
    {registrarModalOpen && <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget && !creating) setRegistrarModalOpen(false) }}>
      <section className="modal registrar-modal" role="dialog" aria-modal="true" aria-labelledby="registrar-modal-title">
        <h2 id="registrar-modal-title">Create registrar account</h2>
        <p className="modal-description">Add a staff account with access to manage document requests.</p>
        {registrarError && <div className="alert error" role="alert">{registrarError}</div>}
        <form className="registrar-modal-form" onSubmit={createRegistrar}>
          <label>Full name<input autoFocus autoComplete="name" placeholder="Enter full name" minLength="2" maxLength="120" required value={registrar.full_name} onChange={e => setRegistrar({ ...registrar, full_name: e.target.value })} /></label>
          <label>Email address<input type="email" autoComplete="email" placeholder="name@example.com" maxLength="254" required value={registrar.email} onChange={e => setRegistrar({ ...registrar, email: e.target.value })} /></label>
          <label>Password<input type="password" autoComplete="new-password" placeholder="At least 8 characters" minLength="8" maxLength="128" required value={registrar.password} onChange={e => setRegistrar({ ...registrar, password: e.target.value })} /></label>
          <div className="modal-actions"><button className="secondary-button" type="button" disabled={creating} onClick={() => setRegistrarModalOpen(false)}>Cancel</button><button className="primary-button" type="submit" disabled={creating}>{creating ? 'Creating...' : 'Create registrar'}</button></div>
        </form>
      </section>
    </div>}
    <section className="panel">
      <div className="history-tools"><SearchBar value={search} onChange={setSearch} placeholder="Search name or email" /><span className="result-count">{users.length} {users.length === 1 ? 'account' : 'accounts'}</span></div>
      {error && <div className="alert error" role="alert">{error}</div>}
      {message && <div className="alert" role="status">{message}</div>}
      {loading ? <div className="loading-spinner" role="status">Loading accounts…</div> : <div className="table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>System Role</th><th>User Type</th><th>Account Status</th><th>Created</th><th>Last Login</th><th>Action</th></tr></thead><tbody>
        {users.map(u => <tr key={u.id}>
          <td data-label="Name">{u.full_name}</td><td data-label="Email">{u.email}</td>
          <td data-label="System Role"><select value={u.role} disabled={u.id === currentUser?.id || updatingUserId === u.id} onChange={event => updateRole(u.id, event.target.value)} aria-label={`System role for ${u.full_name}`}><option value="User">User</option><option value="Registrar">Registrar</option><option value="Administrator">Administrator</option></select></td>
          <td data-label="User Type">{u.member_type || (u.role === 'User' ? 'Not set' : 'Staff')}</td>
          <td data-label="Account Status"><span className={`account-state ${u.is_active ? 'active' : 'inactive'}`}>{u.is_active ? 'Active' : 'Inactive'}</span></td>
          <td data-label="Created">{new Date(u.created_at).toLocaleDateString()}</td><td data-label="Last Login">{u.last_login ? new Date(u.last_login).toLocaleString() : '—'}</td>
          <td data-label="Action">{u.id !== currentUser?.id && <button className="danger-button" onClick={() => deleteUser(u)}>Delete</button>}</td>
        </tr>)}
      </tbody></table>{!users.length && <div className="empty-state">No matching accounts found.</div>}</div>}
    </section>
  </>
}
