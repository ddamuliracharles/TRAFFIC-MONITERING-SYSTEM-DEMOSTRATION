import { Map } from '../components/Map'
import { LayerControl } from '../components/LayerControl'
import { MapControls } from '../components/MapControls'
import { MapLegend } from '../components/MapLegend'
import { AdminFilter } from '../components/AdminFilter'
import { DistrictStatsPanel } from '../components/DistrictStatsPanel'
import { SegmentDetailPanel } from '../components/SegmentDetailPanel'
import { AboutUGISModal } from '../components/AboutUGISModal'
import styles from './MapPage.module.css'

export function MapPage() {
  return (
    <div className={styles.mapPage}>
      <AboutUGISModal />
      <div className={styles.mapTopBar}>
        <AdminFilter />
      </div>
      <div className={styles.mapWrap}>
        <div className={styles.mapContainer}>
          <Map />
        </div>
        <LayerControl />
        <MapLegend />
        <MapControls />
        <DistrictStatsPanel />
        <SegmentDetailPanel />
      </div>
    </div>
  )
}
