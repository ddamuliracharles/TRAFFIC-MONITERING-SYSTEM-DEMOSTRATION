import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { IdentityStrip } from './components/IdentityStrip'
import { NavBar } from './components/NavBar'
import { CoatWatermark } from './components/CoatWatermark'
import { SearchOverlay } from './components/SearchOverlay'
import { Footer } from './components/Footer'
import { useApiErrorStore } from './stores/apiErrorStore'
import { LoginPage } from './pages/LoginPage'
import { MapPage } from './pages/MapPage'
import { MaintenancePage } from './pages/MaintenancePage'
import { BudgetPage } from './pages/BudgetPage'
import { ReportsPage } from './pages/ReportsPage'
import { SurveysPage } from './pages/SurveysPage'
import { AdminPage } from './pages/AdminPage'
import styles from './App.module.css'

function App() {
  const location = useLocation()
  const apiError = useApiErrorStore((s) => s.message)
  const setApiError = useApiErrorStore((s) => s.setError)
  const isLogin = location.pathname === '/login'

  return (
    <div className={styles.app}>
      {apiError && (
        <div className={styles.errorBanner} role="alert">
          <span>{apiError}</span>
          <button type="button" onClick={() => setApiError(null)} aria-label="Dismiss">×</button>
        </div>
      )}
      {!isLogin && (
        <>
          <NavBar />
          <IdentityStrip />
        </>
      )}
      <SearchOverlay />
      {!isLogin && <CoatWatermark />}
      <main className={styles.main}>
        <div className={styles.mainInner}>
          <Routes>
          <Route path="/" element={<Navigate to="/map" replace />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/map" element={<MapPage />} />
          <Route path="/maintenance" element={<MaintenancePage />} />
          <Route path="/budget" element={<BudgetPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/surveys" element={<SurveysPage />} />
          <Route path="/admin" element={<AdminPage />} />
        </Routes>
        </div>
      </main>
      {!isLogin && <Footer />}
    </div>
  )
}

export default App
