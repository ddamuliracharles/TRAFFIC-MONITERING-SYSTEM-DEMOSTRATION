import { useState } from 'react'
import { useQuery, useQueryClient } from 'react-query'
import { useAuthStore } from '../stores/authStore'
import { getUsers, createUser, getDistricts } from '../api/client'
import styles from './AdminPage.module.css'

const ROLES = ['Public', 'Field Surveyor', 'District Engineer', 'System Admin']

export function AdminPage() {
  const user = useAuthStore((s) => s.user)
  const queryClient = useQueryClient()
  const [formOpen, setFormOpen] = useState(false)
  const [formEmail, setFormEmail] = useState('')
  const [formPassword, setFormPassword] = useState('')
  const [formName, setFormName] = useState('')
  const [formRole, setFormRole] = useState('Public')
  const [formDistrictId, setFormDistrictId] = useState('')
  const [formError, setFormError] = useState('')

  const { data: usersData, isLoading } = useQuery('users', () => getUsers(), { enabled: user?.role === 'System Admin' })
  const { data: districtsData } = useQuery('districts', () => getDistricts())
  const users = usersData?.items ?? []
  const districts = districtsData?.items ?? []

  if (user?.role !== 'System Admin') {
    return (
      <div className={styles.page}>
        <h1>Admin</h1>
        <p>You need System Admin role to access this page.</p>
      </div>
    )
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')
    try {
      await createUser({
        email: formEmail,
        password: formPassword,
        name: formName || undefined,
        role: formRole,
        district_id: formDistrictId || undefined,
        active: true,
      })
      queryClient.invalidateQueries('users')
      setFormOpen(false)
      setFormEmail('')
      setFormPassword('')
      setFormName('')
      setFormRole('Public')
      setFormDistrictId('')
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to create user')
    }
  }

  return (
    <div className={styles.page}>
      <h1>User & System Administration</h1>
      <div className={styles.toolbar}>
        <button type="button" className={styles.btn} onClick={() => setFormOpen(true)} title="Create a new user account">Add User</button>
      </div>

      {formOpen && (
        <div className={styles.formCard}>
          <h2>New user</h2>
          <form onSubmit={handleCreate} className={styles.form}>
            <label>Email <input type="email" value={formEmail} onChange={(e) => setFormEmail(e.target.value)} required className={styles.input} /></label>
            <label>Password <input type="password" value={formPassword} onChange={(e) => setFormPassword(e.target.value)} required minLength={6} className={styles.input} /></label>
            <label>Name <input type="text" value={formName} onChange={(e) => setFormName(e.target.value)} className={styles.input} /></label>
            <label>Role <select value={formRole} onChange={(e) => setFormRole(e.target.value)} className={styles.select}>
              {ROLES.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select></label>
            <label>District <select value={formDistrictId} onChange={(e) => setFormDistrictId(e.target.value)} className={styles.select}>
              <option value="">—</option>
              {districts.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select></label>
            {formError && <p className={styles.error}>{formError}</p>}
            <div className={styles.formActions}>
              <button type="submit" className={styles.btn} title="Create the new user">Create</button>
              <button type="button" className={styles.btnSecondary} onClick={() => setFormOpen(false)} title="Cancel and close form">Cancel</button>
            </div>
          </form>
        </div>
      )}

      {isLoading && <p>Loading users…</p>}
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Email</th>
              <th>Name</th>
              <th>Role</th>
              <th>District</th>
              <th>Active</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.email}</td>
                <td>{u.name ?? '—'}</td>
                <td>{u.role}</td>
                <td>{districts.find((d) => d.id === u.district_id)?.name ?? '—'}</td>
                <td>{u.active ? 'Yes' : 'No'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
