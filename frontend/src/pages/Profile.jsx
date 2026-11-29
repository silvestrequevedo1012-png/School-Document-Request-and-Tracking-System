import { useAuth } from '../context/AuthContext'

export default function Profile() {
  const { user } = useAuth()
  const staff = user?.role === 'Administrator' || user?.role === 'Registrar'
  const initials = user?.full_name?.split(' ').filter(Boolean).slice(0, 2).map(part => part[0]).join('').toUpperCase()
  return (
    <>
      <div className="page-heading">
        <div><p className="eyebrow">Account</p><h1>Profile</h1></div>
      </div>
      <section className={`profile-card ${staff ? 'profile-card-staff' : ''}`}>
        <div className="profile-summary">
          {user?.profile_picture
            ? <img className="profile-avatar" src={user.profile_picture} alt={`${user.full_name}'s profile`} />
            : <div className="profile-avatar profile-avatar-fallback" aria-hidden="true">{initials || 'U'}</div>}
          <div>
            <h2>{user?.full_name || 'User'}</h2>
            <p>{user?.email}</p>
            <span className="profile-role">{user?.role}</span>
          </div>
        </div>
        <div className="profile-details">
          <h3>Account information</h3>
          <dl>
            <dt>Full name</dt><dd>{user?.full_name || '—'}</dd>
            <dt>Email address</dt><dd>{user?.email || '—'}</dd>
            <dt>System role</dt><dd>{user?.role || '—'}</dd>
            {staff
              ? <>
                  <dt>School ID</dt><dd>{user?.school_id || '—'}</dd>
                  <dt>Department</dt><dd>{user?.department || '—'}</dd>
                </>
              : <>
                  <dt>School affiliation</dt><dd>{user?.member_type || '—'}</dd>
                  <dt>School ID</dt><dd>{user?.school_id || '—'}</dd>
                  <dt>Address</dt><dd>{user?.address || '—'}</dd>
                  <dt>Age</dt><dd>{user?.age ?? '—'}</dd>
                  <dt>Contact number</dt><dd>{user?.contact_number || '—'}</dd>
                  <dt>Department</dt><dd>{user?.department || '—'}</dd>
                  <dt>Course</dt><dd>{user?.course || '—'}</dd>
                  {user?.member_type === 'Graduated' && <>
                    <dt>Graduation year</dt><dd>{user?.graduation_year || '—'}</dd>
                  </>}
                </>}
          </dl>
        </div>
      </section>
    </>
  )
}
