export const TILE_URL = import.meta.env.VITE_TILE_URL || 'http://localhost:3000'

/* Default: Carto Voyager — roads, terrain, settlements (free, no key) */
export const DEFAULT_BASEMAP_STYLE = 'https://basemaps.cartocdn.com/gl/voyager-gl-style/style.json'

const mapboxToken = import.meta.env.VITE_MAPBOX_TOKEN as string | undefined
export const MAPBOX_SATELLITE_STYLE = mapboxToken
  ? `https://api.mapbox.com/styles/v1/mapbox/satellite-streets-v12?access_token=${mapboxToken}`
  : DEFAULT_BASEMAP_STYLE
export const MAPBOX_TERRAIN_STYLE = mapboxToken
  ? `https://api.mapbox.com/styles/v1/mapbox/outdoors-v12?access_token=${mapboxToken}`
  : DEFAULT_BASEMAP_STYLE

/** Road and railway styling — re-exported from map design (Uganda spec). */
export {
  ROAD_CLASS_COLORS,
  ROAD_CLASS_WIDTH,
  ROAD_CLASS_A_CASING,
  ROAD_TRACK_COLOR,
  ROAD_TRACK_WIDTH,
  ROAD_TRACK_DASH,
  PCI_COLORS,
  PCI_LINE_COLOR_EXPR,
  RAILWAY_STATUS_STYLE,
  RAILWAY_STATUS_COLORS,
  RAILWAY_STATUS_WIDTH,
  RAILWAY_STATUS_DASH,
  BOUNDARY,
  SPOTLIGHT,
} from './config/mapDesign'
