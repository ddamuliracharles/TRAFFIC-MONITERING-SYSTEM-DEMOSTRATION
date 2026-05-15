import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useMapStore } from '../stores/mapStore'
import { useAuthStore } from '../stores/authStore'
import styles from './NavBar.module.css'

const NAV_ITEMS_MAIN = [
  { path: '/map', label: 'Map' },
  { path: '/maintenance', label: 'Maintenance' },
  { path: '/budget', label: 'Budget' },
  { path: '/reports', label: 'Reports' },
  { path: '/surveys', label: 'Surveys' },
]

function getInitials(name: string, email: string): string {
  if (name?.trim()) {
    const parts = name.trim().split(/\s+/)
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
    return name.slice(0, 2).toUpperCase()
  }
  if (email?.trim()) return email.slice(0, 2).toUpperCase()
  return 'UG'
}

export function NavBar() {
  const location = useLocation()
  const navigate = useNavigate()
  const setSearchOpen = useMapStore((s) => s.setSearchOpen)
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)
  const [menuOpen, setMenuOpen] = useState(false)

  const navItems = user?.role === 'System Admin' ? [...NAV_ITEMS_MAIN, { path: '/admin', label: 'Admin' }] : NAV_ITEMS_MAIN
  const displayRole = user?.role === 'System Admin' ? 'Super Admin' : user?.role ?? 'User'

  return (
    <nav className={styles.nav}>
      <div className={styles.brand}>
        <Link to="/map" className={styles.brandLink} title="Go to Map">
          <span className={styles.crest} aria-hidden>🦅</span>
          <span className={styles.divider} aria-hidden />
          <span className={styles.subtitle}>Uganda Infrastructure GIS</span>
        </Link>
      </div>
      <ul className={styles.links}>
        {navItems.map(({ path, label }) => (
          <li key={path}>
            <Link
              to={path}
              className={location.pathname === path ? styles.linkActive : styles.link}
              title={path === '/map' ? 'View map and boundaries' : path === '/maintenance' ? 'Maintenance backlog and work orders' : path === '/budget' ? 'Budget and financial tracking' : path === '/reports' ? 'Generate reports' : path === '/surveys' ? 'Condition surveys' : path === '/admin' ? 'User and system administration' : `Go to ${label}`}
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
      <div className={styles.right}>
        <button
          type="button"
          className={styles.iconBtn}
          title="Search (Ctrl+K)"
          aria-label="Search"
          onClick={() => setSearchOpen(true)}
        >
          🔍
        </button>
        {user ? (
          <div className={styles.userWrap}>
            <button
              type="button"
              className={styles.userChip}
              onClick={() => setMenuOpen((o) => !o)}
              title={user.email}
              aria-label="User menu"
            >
              <span className={styles.avatar}>{getInitials(user.name, user.email)}</span>
              <span className={styles.userLabel}>
                {displayRole} <span className={styles.chevron}>▾</span>
              </span>
            </button>
            {menuOpen && (
              <>
                <div className={styles.backdrop} onClick={() => setMenuOpen(false)} aria-hidden />
                <div className={styles.dropdown}>
                  <p className={styles.dropdownEmail}>{user.email}</p>
                  <p className={styles.dropdownRole}>{user.role}</p>
                  <button type="button" className={styles.dropdownItem} onClick={() => { setMenuOpen(false); navigate('/admin') }}>
                    My Profile
                  </button>
                  <button type="button" className={styles.dropdownItem} onClick={() => { setMenuOpen(false); navigate('/admin') }}>
                    System Settings
                  </button>
                  <div className={styles.dropdownDivider} aria-hidden />
                  <button
                    type="button"
                    className={styles.dropdownBtn}
                    onClick={() => {
                      logout()
                      setMenuOpen(false)
                      navigate('/map')
                    }}
                  >
                    Sign Out
                  </button>
                </div>
              </>
            )}
          </div>
        ) : (
          <Link to="/login" className={styles.loginBtn} title="Sign in to UGIS">
            Login
          </Link>
        )}
      </div>
    </nav>
  )
}
