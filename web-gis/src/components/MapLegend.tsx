import { useState } from 'react'
import { useMapStore } from '../stores/mapStore'
import { PCI_COLORS, ROAD_CLASS_COLORS } from '../config'
import styles from './MapLegend.module.css'

export function MapLegend() {
  const [collapsed, setCollapsed] = useState(false)
  const conditionHeatmapVisible = useMapStore((s) => s.conditionHeatmapVisible)

  if (collapsed) {
    return (
      <div className={styles.legend} title="Map legend (road classes, railways, boundaries)">
        <button type="button" className={styles.toggleBtn} onClick={() => setCollapsed(false)} title="Expand legend" aria-label="Expand legend">
          ▾
        </button>
      </div>
    )
  }

  return (
    <div className={styles.legend}>
      <div className={styles.header}>
        <span className={styles.title}>Legend</span>
        <button type="button" className={styles.toggleBtn} onClick={() => setCollapsed(true)} title="Collapse legend" aria-label="Collapse legend">
          ▴
        </button>
      </div>
      <div className={styles.body}>
        <section className={styles.section}>
          <div className={styles.sectionTitle}>Roads</div>
          <div className={styles.row}>
            <span className={styles.swatch} style={{ borderBottom: `4px solid ${ROAD_CLASS_COLORS.A}` }} />
            <span>Class A · National Highway</span>
          </div>
          <div className={styles.row}>
            <span className={styles.swatch} style={{ borderBottom: `3px solid ${ROAD_CLASS_COLORS.B}` }} />
            <span>Class B · Regional Road</span>
          </div>
          <div className={styles.row}>
            <span className={styles.swatch} style={{ borderBottom: `2px solid ${ROAD_CLASS_COLORS.C}` }} />
            <span>Class C · District Road</span>
          </div>
          <div className={styles.row}>
            <span className={styles.swatch} style={{ borderBottom: `1.5px solid ${ROAD_CLASS_COLORS.D}` }} />
            <span>Class D · Community Road</span>
          </div>
          <div className={styles.row}>
            <span className={styles.swatchDashed} style={{ borderBottomColor: ROAD_CLASS_COLORS.Village }} />
            <span>Track / Unclassified</span>
          </div>
        </section>
        <section className={styles.section}>
          <div className={styles.sectionTitle}>Railways</div>
          <div className={styles.row}>
            <span className={styles.swatchDashed} style={{ borderBottomColor: '#1A1A1A' }} />
            <span>Main Railway Line</span>
          </div>
          <div className={styles.row}>
            <span className={styles.swatchDashed} style={{ borderBottomColor: '#B0B8C4', opacity: 0.5 }} />
            <span>Disused Line</span>
          </div>
        </section>
        {conditionHeatmapVisible && (
          <section className={styles.section}>
            <div className={styles.sectionTitle}>Condition</div>
            <div className={styles.row}>
              <span className={styles.dot} style={{ background: PCI_COLORS.good }} />
              <span>Good</span>
            </div>
            <div className={styles.row}>
              <span className={styles.dot} style={{ background: PCI_COLORS.fair }} />
              <span>Fair</span>
            </div>
            <div className={styles.row}>
              <span className={styles.dot} style={{ background: PCI_COLORS.poor }} />
              <span>Poor</span>
            </div>
            <div className={styles.row}>
              <span className={styles.dot} style={{ background: PCI_COLORS.veryPoor }} />
              <span>Very Poor</span>
            </div>
            <div className={styles.row}>
              <span className={styles.dot} style={{ background: PCI_COLORS.unsurveyed }} />
              <span>Unsurveyed</span>
            </div>
          </section>
        )}
        <section className={styles.section}>
          <div className={styles.sectionTitle}>Boundaries</div>
          <div className={styles.row}>
            <span className={styles.swatch} style={{ borderBottom: '2.5px solid #0A1F44' }} />
            <span>Region</span>
          </div>
          <div className={styles.row}>
            <span className={styles.swatch} style={{ borderBottom: '1.5px solid #1A5C2A' }} />
            <span>District</span>
          </div>
        </section>
      </div>
    </div>
  )
}
