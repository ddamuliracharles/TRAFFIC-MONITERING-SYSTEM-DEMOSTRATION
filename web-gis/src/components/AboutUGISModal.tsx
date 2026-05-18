import { useQuery } from 'react-query'
import { useMapStore } from '../stores/mapStore'
import { getHealth } from '../api/client'
import { formatDate } from '../utils/format'
import styles from './AboutUGISModal.module.css'

const VERSION = '1.0.0'

export function AboutUGISModal() {
  const aboutOpen = useMapStore((s) => s.aboutOpen)
  const setAboutOpen = useMapStore((s) => s.setAboutOpen)
  const { data: health } = useQuery('health', getHealth, { enabled: aboutOpen })

  if (!aboutOpen) return null

  return (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-labelledby="about-title">
      <div className={styles.backdrop} onClick={() => setAboutOpen(false)} aria-hidden />
      <div className={styles.modal}>
        <h2 id="about-title" className={styles.title}>About UGIS</h2>
        <p className={styles.version}>Version {VERSION}</p>
        <dl className={styles.dl}>
          <dt>Road segments</dt>
          <dd>{health?.road_count != null ? health.road_count.toLocaleString() : '—'}</dd>
          <dt>Railway segments</dt>
          <dd>{health?.railway_count != null ? health.railway_count.toLocaleString() : '—'}</dd>
          <dt>Last data update</dt>
          <dd>{formatDate(health?.last_updated)}</dd>
          <dt>Data sources</dt>
          <dd>OpenStreetMap (OSM), Geofabrik Uganda extract; condition and maintenance from surveys and interventions.</dd>
          <dt>Contact</dt>
          <dd>Uganda Infrastructure GIS — contact your system administrator.</dd>
        </dl>
        <button type="button" className={styles.closeBtn} onClick={() => setAboutOpen(false)}>Close</button>
      </div>
    </div>
  )
}
