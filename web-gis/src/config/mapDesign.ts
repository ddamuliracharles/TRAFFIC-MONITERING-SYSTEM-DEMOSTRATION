/**
 * UGIS map design tokens — zoom-responsive layers, road hierarchy,
 * boundaries, railways, and PCI condition overlay.
 */

/** Uganda road classification → visual weight (spec) */
export const ROAD_CLASS_COLORS: Record<string, string> = {
  A: '#C8102E',       // Uganda red — National Highways
  B: '#B8940A',       // Gold/amber — Regional
  C: '#1A5C2A',       // Government green — District
  D: '#718096',       // Medium gray — Community/feeder
  Urban: '#718096',
  Village: '#B0B8C4', // Light gray — tracks
}

/** Class A casing (darker border each side) */
export const ROAD_CLASS_A_CASING = '#8B0A1F'

/** Line width (px) by road class */
export const ROAD_CLASS_WIDTH: Record<string, number> = {
  A: 4,
  B: 3,
  C: 2,
  D: 1.5,
  Urban: 2,
  Village: 1,
}

/** Track / unclassified: dashed */
export const ROAD_TRACK_COLOR = '#B0B8C4'
export const ROAD_TRACK_WIDTH = 1
export const ROAD_TRACK_DASH = [4, 4]

/** PCI condition overlay (when heatmap ON) — Good/Fair/Poor/Very Poor/Unsurveyed */
export const PCI_COLORS = {
  good: '#1A5C2A',      // 71-100
  fair: '#FCDC04',     // 56-70 gold
  poor: '#FF9F0A',     // 41-55 amber
  veryPoor: '#C8102E',  // 0-40 red
  unsurveyed: '#B0B8C4', // gray dashed
}

/** MapLibre step expression for line-color from pci_score */
export const PCI_LINE_COLOR_EXPR = [
  'step', ['coalesce', ['get', 'pci_score'], -1],
  PCI_COLORS.unsurveyed,
  26, PCI_COLORS.veryPoor,
  41, PCI_COLORS.poor,
  56, PCI_COLORS.fair,
  71, PCI_COLORS.good,
  101, PCI_COLORS.good,
]

/** Railway — main line (operational): alternating black/white dashes */
export const RAILWAY_MAIN_COLOR = '#1A1A1A'
export const RAILWAY_MAIN_WIDTH = 3
export const RAILWAY_MAIN_DASH = [6, 4] as [number, number] // black 6px, gap 4px (white from map background)

/** Branch lines */
export const RAILWAY_BRANCH_COLOR = '#4A5568'
export const RAILWAY_BRANCH_WIDTH = 2
export const RAILWAY_BRANCH_DASH = [6, 4] as [number, number]

/** Disused/abandoned */
export const RAILWAY_DISUSED_COLOR = '#B0B8C4'
export const RAILWAY_DISUSED_WIDTH = 1.5
export const RAILWAY_DISUSED_OPACITY = 0.5
export const RAILWAY_DISUSED_DASH = [4, 4] as [number, number]

export const RAILWAY_STATUS_STYLE: Record<string, { color: string; width: number; dash: [number, number]; opacity?: number }> = {
  Operational: { color: RAILWAY_MAIN_COLOR, width: RAILWAY_MAIN_WIDTH, dash: RAILWAY_MAIN_DASH },
  Degraded: { color: RAILWAY_BRANCH_COLOR, width: RAILWAY_BRANCH_WIDTH, dash: RAILWAY_BRANCH_DASH },
  Suspended: { color: RAILWAY_BRANCH_COLOR, width: RAILWAY_BRANCH_WIDTH, dash: RAILWAY_DISUSED_DASH },
  Abandoned: { color: RAILWAY_DISUSED_COLOR, width: RAILWAY_DISUSED_WIDTH, dash: RAILWAY_DISUSED_DASH, opacity: RAILWAY_DISUSED_OPACITY },
  'Under Construction': { color: RAILWAY_BRANCH_COLOR, width: RAILWAY_BRANCH_WIDTH, dash: [4, 4] },
  Proposed: { color: RAILWAY_DISUSED_COLOR, width: 1, dash: RAILWAY_DISUSED_DASH, opacity: 0.5 },
}

/** Flattened for MapLibre match expressions (backward compat) */
export const RAILWAY_STATUS_COLORS: Record<string, string> = Object.fromEntries(
  Object.entries(RAILWAY_STATUS_STYLE).map(([k, v]) => [k, v.color])
)
export const RAILWAY_STATUS_WIDTH: Record<string, number> = Object.fromEntries(
  Object.entries(RAILWAY_STATUS_STYLE).map(([k, v]) => [k, v.width])
)
export const RAILWAY_STATUS_DASH: Record<string, number[]> = Object.fromEntries(
  Object.entries(RAILWAY_STATUS_STYLE).map(([k, v]) => [k, v.dash])
)

/** Boundary hierarchy — stroke weight: Region > District > County > Sub-county > Parish */
export const BOUNDARY = {
  region: {
    stroke: '#0A1F44',
    strokeWidth: 2.5,
    fill: 'transparent',
    labelSize: 18,
    labelWeight: 'bold',
  },
  district: {
    stroke: '#1A5C2A',
    strokeWidth: 1.5,
    selectedFill: 'rgba(26,92,42,0.08)',
    unselectedFill: 'rgba(0,0,0,0.03)',
    labelSize: 14,
    labelWeight: '600',
  },
  county: {
    stroke: '#4A5568',
    strokeWidth: 1,
    selectedFill: 'rgba(26,92,42,0.12)',
    labelSize: 12,
  },
  subCounty: {
    stroke: '#718096',
    strokeWidth: 0.75,
    dash: [8, 4],
    labelSize: 11,
  },
  parish: {
    stroke: '#B0B8C4',
    strokeWidth: 0.5,
    labelSize: 10,
  },
}

/** Selected area spotlight */
export const SPOTLIGHT = {
  selectedFill: 'rgba(26,92,42,0.12)',
  selectedBorder: '#1A5C2A',
  selectedBorderWidth: 2,
  siblingFill: 'rgba(0,0,0,0.04)',
  siblingBorder: '#9AA5B4',
  outsideFill: 'rgba(255,255,255,0.6)',
  outsideBorder: '#DDE3D8',
}
