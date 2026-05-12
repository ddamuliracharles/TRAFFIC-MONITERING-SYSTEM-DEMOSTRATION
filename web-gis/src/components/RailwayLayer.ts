import type { Map as MapLibreMap, LngLat } from 'maplibre-gl'
import { TILE_URL, RAILWAY_STATUS_COLORS } from '../config'

const SOURCE_ID = 'railway_segments'
const LAYER_ID = 'railway_segments_line'

export const RailwayLayer = {
  addToMap(map: MapLibreMap) {
    map.addSource(SOURCE_ID, {
      type: 'vector',
      tiles: [`${TILE_URL}/railway_segments/{z}/{x}/{y}`],
      minzoom: 6,
      maxzoom: 14,
    })
    map.addLayer({
      id: LAYER_ID,
      type: 'line',
      source: SOURCE_ID,
      'source-layer': 'railway_segments',
      paint: {
        'line-color': [
          'match',
          ['get', 'operational_status'],
          'Operational', RAILWAY_STATUS_COLORS.Operational,
          'Degraded', RAILWAY_STATUS_COLORS.Degraded,
          'Suspended', RAILWAY_STATUS_COLORS.Suspended,
          'Abandoned', RAILWAY_STATUS_COLORS.Abandoned,
          'Under Construction', RAILWAY_STATUS_COLORS['Under Construction'],
          'Proposed', RAILWAY_STATUS_COLORS.Proposed,
          '#94a3b8',
        ],
        'line-width': ['interpolate', ['linear'], ['zoom'], 8, 2, 12, 4],
        'line-dasharray': [2, 1],
      },
    })
  },
  setVisibility(map: MapLibreMap, visible: boolean) {
    map.setLayoutProperty(LAYER_ID, 'visibility', visible ? 'visible' : 'none')
  },
  onClick(map: MapLibreMap, handler: (feature: GeoJSON.Feature | null, lngLat: LngLat | null) => void) {
    map.on('click', LAYER_ID, (e) => {
      const f = e.features?.[0]
      handler(f ?? null, e.lngLat ?? null)
    })
    map.getCanvas().style.cursor = ''
    map.on('mouseenter', LAYER_ID, () => { map.getCanvas().style.cursor = 'pointer' })
    map.on('mouseleave', LAYER_ID, () => { map.getCanvas().style.cursor = '' })
  },
}
