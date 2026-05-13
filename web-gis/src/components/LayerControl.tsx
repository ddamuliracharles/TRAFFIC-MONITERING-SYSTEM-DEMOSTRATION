import { useState } from 'react'
import { useMapStore } from '../stores/mapStore'
import styles from './LayerControl.module.css'

const PCI_LEGEND = [
  { color: '#34C759', label: 'PCI 86-100' },
  { color: '#84cc16', label: 'PCI 71-85' },
  { color: '#FF9F0A', label: 'PCI 56-70' },
  { color: '#f97316', label: 'PCI 41-55' },
  { color: '#FF3B30', label: 'PCI 26-40' },
  { color: '#7f1d1d', label: 'PCI 0-25' },
  { color: '#94a3b8', label: 'No survey' },
]

const FLOOD_LEGEND = [
  { color: '#FF9F0A', label: 'Seasonal' },
  { color: '#f97316', label: 'High' },
  { color: '#FF3B30', label: 'Very High' },
]

const LAYER_CONFIG = [
  { key: 'roads' as const, label: 'Roads', swatch: 'line', swatchColor: '#f97316' },
  { key: 'railways' as const, label: 'Railways', swatch: 'dashed', swatchColor: '#eab308' },
  { key: 'boundaries' as const, label: 'Boundaries', swatch: 'line', swatchColor: '#ffffff' },
  { key: 'conditionHeatmap' as const, label: 'Condition Heatmap', swatch: 'gradient', swatchColor: 'linear-gradient(90deg,#7f1d1d,#34C759)' },
  { key: 'floodRisk' as const, label: 'Flood Risk', swatch: 'blocks', swatchColor: '#3b82f6' },
  { key: 'structures' as const, label: 'Structures', swatch: 'diamond', swatchColor: '#FF3B30' },
  { key: 'trafficStations' as const, label: 'Traffic Stations', swatch: 'circle', swatchColor: '#34C759' },
  { key: 'railwayStations' as const, label: 'Railway Stations', swatch: 'hex', swatchColor: '#eab308' },
  { key: 'roadReserves' as const, label: 'Road Reserves', swatch: 'hatched', swatchColor: '#94a3b8' },
]

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      className={`${styles.toggle} ${checked ? styles.toggleActive : ''}`}
      onClick={() => onChange(!checked)}
    >
      <span className={styles.toggleKnob} />
    </button>
  )
}

function Swatch({ type, color }: { type: string; color: string }) {
  if (type === 'line') {
    return <div className={styles.swatch} style={{ borderBottom: `2px solid ${color}`, background: 'transparent' }} />
  }
  if (type === 'dashed') {
    return <div className={styles.swatch} style={{ borderBottom: `2px dashed ${color}`, background: 'transparent' }} />
  }
  if (type === 'gradient') {
    return <div className={styles.swatch} style={{ background: color, width: 28 }} />
  }
  if (type === 'blocks') {
    return <div className={styles.swatch} style={{ background: `repeating-linear-gradient(90deg, ${color}, ${color} 3px, transparent 3px, transparent 6px)`, opacity: 0.7 }} />
  }
  if (type === 'diamond') {
    return <div className={styles.swatch} style={{ background: 'transparent', fontSize: 11, color }}>◆</div>
  }
  if (type === 'circle') {
    return <div className={styles.swatch} style={{ background: 'transparent', fontSize: 11, color }}>◉</div>
  }
  if (type === 'hex') {
    return <div className={styles.swatch} style={{ background: 'transparent', fontSize: 11, color }}>⬡</div>
  }
  if (type === 'hatched') {
    return <div className={styles.swatch} style={{ background: `repeating-linear-gradient(-45deg, ${color}, ${color} 1px, transparent 1px, transparent 4px)`, opacity: 0.6 }} />
  }
  return <div className={styles.swatch} style={{ background: color }} />
}

export function LayerControl() {
  const [collapsed, setCollapsed] = useState(false)
  const {
    roadsVisible,
    railwaysVisible,
    boundariesVisible,
    conditionHeatmapVisible,
    floodRiskVisible,
    structuresVisible,
    trafficStationsVisible,
    railwayStationsVisible,
    roadReservesVisible,
    basemapStyle,
    setRoadsVisible,
    setRailwaysVisible,
    setBoundariesVisible,
    setConditionHeatmapVisible,
    setFloodRiskVisible,
    setStructuresVisible,
    setTrafficStationsVisible,
    setRailwayStationsVisible,
    setRoadReservesVisible,
    setBasemapStyle,
    setAboutOpen,
  } = useMapStore()

  const getter = (key: string): boolean => {
    switch (key) {
      case 'roads': return roadsVisible
      case 'railways': return railwaysVisible
      case 'boundaries': return boundariesVisible
      case 'conditionHeatmap': return conditionHeatmapVisible
      case 'floodRisk': return floodRiskVisible
      case 'structures': return structuresVisible
      case 'trafficStations': return trafficStationsVisible
      case 'railwayStations': return railwayStationsVisible
      case 'roadReserves': return roadReservesVisible
      default: return false
    }
  }

  const setter = (key: string, v: boolean) => {
    switch (key) {
      case 'roads': setRoadsVisible(v); break
      case 'railways': setRailwaysVisible(v); break
      case 'boundaries': setBoundariesVisible(v); break
      case 'conditionHeatmap': setConditionHeatmapVisible(v); break
      case 'floodRisk': setFloodRiskVisible(v); break
      case 'structures': setStructuresVisible(v); break
      case 'trafficStations': setTrafficStationsVisible(v); break
      case 'railwayStations': setRailwayStationsVisible(v); break
      case 'roadReserves': setRoadReservesVisible(v); break
    }
  }

  if (collapsed) {
    return (
      <div className={styles.panel} style={{ width: 40, minWidth: 40 }}>
        <div className={styles.header}>
          <button type="button" className={styles.collapseBtn} onClick={() => setCollapsed(false)} title="Expand layers" aria-label="Expand layers">
            →
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <h3 className={styles.title}>LAYERS</h3>
        <button type="button" className={styles.collapseBtn} onClick={() => setCollapsed(true)} title="Collapse">
          ←
        </button>
      </div>
      <div className={styles.body}>
        {LAYER_CONFIG.map(({ key, label, swatch, swatchColor }) => (
          <div key={key} className={styles.layerRow} title={`Toggle ${label} layer on the map`}>
            <Swatch type={swatch} color={swatchColor} />
            <span className={`${styles.layerLabel} ${getter(key) ? styles.layerLabelActive : ''}`}>{label}</span>
            <Toggle checked={getter(key)} onChange={(v) => setter(key, v)} />
          </div>
        ))}
        <div className={styles.divider} />
        <p className={styles.basemapLabel}>BASEMAP</p>
        <div className={styles.pills}>
          {(['default', 'satellite', 'terrain'] as const).map((s) => (
            <button
              key={s}
              type="button"
              className={`${styles.pill} ${basemapStyle === s ? styles.pillActive : ''}`}
              onClick={() => setBasemapStyle(s)}
              title={s === 'default' ? 'Default map style (roads and terrain)' : `Switch to ${s} basemap`}
            >
              {s === 'default' ? 'Default' : s.charAt(0).toUpperCase() + s.slice(1)}
            </button>
          ))}
        </div>
        {conditionHeatmapVisible && (
          <div className={styles.legend}>
            <p className={styles.legendTitle}>PCI score</p>
            {PCI_LEGEND.map((r) => (
              <div key={r.label} className={styles.legendRow}>
                <span className={styles.legendDot} style={{ background: r.color }} /> {r.label}
              </div>
            ))}
          </div>
        )}
        {floodRiskVisible && (
          <div className={styles.legend}>
            <p className={styles.legendTitle}>Flood risk</p>
            {FLOOD_LEGEND.map((r) => (
              <div key={r.label} className={styles.legendRow}>
                <span className={styles.legendDot} style={{ background: r.color }} /> {r.label}
              </div>
            ))}
          </div>
        )}
        {!conditionHeatmapVisible && !floodRiskVisible && (
          <div className={styles.legend}>
            <p className={styles.legendTitle}>Road class</p>
            <div className={styles.legendRow}><span className={styles.legendDot} style={{ background: '#34C759' }} /> A</div>
            <div className={styles.legendRow}><span className={styles.legendDot} style={{ background: '#3b82f6' }} /> B</div>
            <div className={styles.legendRow}><span className={styles.legendDot} style={{ background: '#FF9F0A' }} /> C</div>
            <div className={styles.legendRow}><span className={styles.legendDot} style={{ background: '#f97316' }} /> D</div>
            <div className={styles.legendRow}><span className={styles.legendDot} style={{ background: '#a855f7' }} /> Urban</div>
            <div className={styles.legendRow}><span className={styles.legendDot} style={{ background: '#9ca3af' }} /> Village</div>
          </div>
        )}
        <button type="button" className={styles.infoBtn} onClick={() => setAboutOpen(true)} title="About UGIS">
          ℹ️ About UGIS
        </button>
      </div>
    </div>
  )
}
