/**
 * Uganda coat of arms watermark — behind content on Maintenance, Budget, Reports, Surveys.
 * Not shown on map, login, or admin.
 */
import { useLocation } from 'react-router-dom'
import styles from './CoatWatermark.module.css'

const COAT_OF_ARMS_SRC = '/coat-of-arms.png'

const WATERMARK_PATHS = ['/maintenance', '/budget', '/reports', '/surveys']

export function CoatWatermark() {
  const location = useLocation()
  const show = WATERMARK_PATHS.includes(location.pathname)

  if (!show) return null

  return (
    <div className={styles.watermark} aria-hidden>
      <img src={COAT_OF_ARMS_SRC} alt="" className={styles.img} />
    </div>
  )
}
