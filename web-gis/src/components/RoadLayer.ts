import type { Map as MapLibreMap, LngLat } from 'maplibre-gl'
import {
  TILE_URL,
  ROAD_CLASS_COLORS,
  ROAD_CLASS_WIDTH,
  ROAD_TRACK_COLOR,
  ROAD_TRACK_WIDTH,
  ROAD_TRACK_DASH,
} from '../config'

const SOURCE_ID = 'road_segments'
const LAYER_ID = 'road_segments_line'
const TRACK_LAYER_ID = 'road_segments_track'

export const RoadLayer = {
  addToMap(map: MapLibreMap) {
    map.addSource(SOURCE_ID, {
      type: 'vector',
      tiles: [`${TILE_URL}/road_segments/{z}/{x}/{y}`],
      minzoom: 6,
      maxzoom: 14,
    })
    // Main classified roads (A–D, Urban)
    map.addLayer({
      id: LAYER_ID,
      type: 'line',
      source: SOURCE_ID,
      'source-layer': 'road_segments',
      filter: ['!=', ['get', 'road_class'], 'Village'],
      paint: {
        'line-color': [
          'match',
          ['get', 'road_class'],
          'A', ROAD_CLASS_COLORS.A,
          'B', ROAD_CLASS_COLORS.B,
          'C', ROAD_CLASS_COLORS.C,
          'D', ROAD_CLASS_COLORS.D,
          'Urban', ROAD_CLASS_COLORS.Urban,
          ROAD_TRACK_COLOR,
        ],
        'line-width': [
          'match',
          ['get', 'road_class'],
          'A', ROAD_CLASS_WIDTH.A,
          'B', ROAD_CLASS_WIDTH.B,
          'C', ROAD_CLASS_WIDTH.C,
          'D', ROAD_CLASS_WIDTH.D,
          'Urban', ROAD_CLASS_WIDTH.Urban,
          ROAD_TRACK_WIDTH,
        ],
      },
    })
    // Tracks / unclassified (Village)
    map.addLayer({
      id: TRACK_LAYER_ID,
      type: 'line',
      source: SOURCE_ID,
      'source-layer': 'road_segments',
      filter: ['==', ['get', 'road_class'], 'Village'],
      paint: {
        'line-color': ROAD_TRACK_COLOR,
        'line-width': ROAD_TRACK_WIDTH,
        'line-dasharray': ROAD_TRACK_DASH,
      },
    })
  },
  setVisibility(map: MapLibreMap, visible: boolean) {
    map.setLayoutProperty(LAYER_ID, 'visibility', visible ? 'visible' : 'none')
    if (map.getLayer(TRACK_LAYER_ID)) {
      map.setLayoutProperty(TRACK_LAYER_ID, 'visibility', visible ? 'visible' : 'none')
    }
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
