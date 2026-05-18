/** Get bounding box [sw, ne] from GeoJSON geometry. */
export function getBboxFromGeometry(geometry: GeoJSON.Geometry): [[number, number], [number, number]] {
  const coords: number[][] = []
  function collect(c: GeoJSON.Position | GeoJSON.Position[] | GeoJSON.Position[][]) {
    if (Array.isArray(c)) {
      if (typeof c[0] === 'number') coords.push(c as GeoJSON.Position)
      else c.forEach(collect)
    }
  }
  if (geometry.type === 'Point') coords.push(geometry.coordinates)
  else if (geometry.type === 'LineString') geometry.coordinates.forEach((p) => coords.push(p))
  else if (geometry.type === 'Polygon') geometry.coordinates.forEach((ring) => ring.forEach((p) => coords.push(p)))
  else if (geometry.type === 'MultiPolygon') geometry.coordinates.forEach((poly) => poly.forEach((ring) => ring.forEach((p) => coords.push(p))))
  else return [[0, 0], [1, 1]]
  if (coords.length === 0) return [[0, 0], [1, 1]]
  const lons = coords.map((p) => p[0])
  const lats = coords.map((p) => p[1])
  return [
    [Math.min(...lons), Math.min(...lats)],
    [Math.max(...lons), Math.max(...lats)],
  ]
}

/** Bbox from a FeatureCollection (e.g. district roads). */
export function getBboxFromFeatures(features: GeoJSON.Feature[]): [[number, number], [number, number]] | null {
  if (features.length === 0) return null
  const all: number[][] = []
  for (const f of features) {
    if (!f.geometry) continue
    const [sw, ne] = getBboxFromGeometry(f.geometry)
    all.push(sw, ne)
  }
  if (all.length === 0) return null
  const lons = all.map((p) => p[0])
  const lats = all.map((p) => p[1])
  return [
    [Math.min(...lons), Math.min(...lats)],
    [Math.max(...lons), Math.max(...lats)],
  ]
}
