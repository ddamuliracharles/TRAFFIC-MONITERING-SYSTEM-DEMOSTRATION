import { useEffect, useState, useRef } from 'react'
import { useMapStore } from '../stores/mapStore'
import styles from './MapControls.module.css'

const UGANDA_BOUNDS: [[number, number], [number, number]] = [
  [29.2, -1.5],
  [35.0, 4.2],
]

export function MapControls() {
  const map = useMapStore((s) => s.mapInstance)
  const [coords, setCoords] = useState<string | null>(null)
  const [coordsRaw, setCoordsRaw] = useState<string>('')
  const [scaleText, setScaleText] = useState('')
  const [toast, setToast] = useState<string | null>(null)
  const setSearchOpen = useMapStore((s) => s.setSearchOpen)

  useEffect(() => {
    if (!map) return
    const onMove = () => {
      const c = map.getCenter()
      const zoom = map.getZoom()
      setCoords(`${c.lat >= 0 ? c.lat.toFixed(3) : Math.abs(c.lat).toFixed(3)}°${c.lat >= 0 ? 'N' : 'S'}, ${c.lng >= 0 ? c.lng.toFixed(3) : Math.abs(c.lng).toFixed(3)}°${c.lng >= 0 ? 'E' : 'W'}`)
      setCoordsRaw(`${c.lat.toFixed(6)}, ${c.lng.toFixed(6)}`)
      const metersPerPixel = (156543.03392 * Math.cos((c.lat * Math.PI) / 180)) / Math.pow(2, zoom)
      const scaleBarPx = 80
      const scaleM = Math.round((scaleBarPx * metersPerPixel) / 100) * 100
      if (scaleM >= 1000) setScaleText(`${scaleM / 1000} km`)
      else if (scaleM >= 1) setScaleText(`${scaleM} m`)
      else setScaleText('< 1 m')
    }
    map.on('move', onMove)
    map.on('moveend', onMove)
    onMove()
    return () => {
      map.off('move', onMove)
      map.off('moveend', onMove)
    }
  }, [map])

  useEffect(() => {
    if (!map) return
    const h = (e: { lngLat: { lat: number; lng: number } }) => {
      const c = e.lngLat
      setCoords(`${c.lat >= 0 ? c.lat.toFixed(3) : Math.abs(c.lat).toFixed(3)}°${c.lat >= 0 ? 'N' : 'S'}, ${c.lng >= 0 ? c.lng.toFixed(3) : Math.abs(c.lng).toFixed(3)}°${c.lng >= 0 ? 'E' : 'W'}`)
      setCoordsRaw(`${c.lat.toFixed(6)}, ${c.lng.toFixed(6)}`)
    }
    map.on('mousemove', h)
    return () => map.off('mousemove', h)
  }, [map])

  const copyCoords = () => {
    if (coordsRaw && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(coordsRaw).then(() => {
        setToast('Coordinates copied')
        setTimeout(() => setToast(null), 2000)
      })
    }
  }

  if (!map) return null

  return (
    <>
      <div className={styles.zoomGroup}>
        <button
          type="button"
          className={styles.zoomBtn}
          onClick={() => map.zoomIn()}
          aria-label="Zoom in"
          title="Zoom in"
        >
          +
        </button>
        <button
          type="button"
          className={styles.zoomBtn}
          onClick={() => map.zoomOut()}
          aria-label="Zoom out"
          title="Zoom out"
        >
          −
        </button>
        <button
          type="button"
          className={styles.zoomBtn}
          onClick={() => map.fitBounds(UGANDA_BOUNDS, { padding: 40, maxZoom: 12 })}
          aria-label="Reset view to Uganda"
          title="Reset view to Uganda (default)"
        >
          ⊙
        </button>
      </div>
      <div className={styles.toolGroup}>
        <button
          type="button"
          className={styles.toolBtn}
          onClick={() => setSearchOpen(true)}
          title="Search for a place or road (Ctrl+K)"
          aria-label="Search"
        >
          🔍
        </button>
      </div>
      <div className={styles.scaleBar}>
        <div className={styles.scaleLine} />
        <span className={styles.scaleText}>{scaleText}</span>
      </div>
      <button
        type="button"
        className={styles.coordsPill}
        onClick={copyCoords}
        title="Click to copy coordinates to clipboard"
      >
        📍 {coords ?? '—'}
      </button>
      {toast && <div className={styles.toast}>{toast}</div>}
    </>
  )
}
