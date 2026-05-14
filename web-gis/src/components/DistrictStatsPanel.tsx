import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from 'react-query'
import { useMapStore, getScope } from '../stores/mapStore'
import { getAdminStats, getDistrict, getRegion, getCounty, getSubCounty, getParish } from '../api/client'
import type { AdminStats } from '../api/client'
import styles from './DistrictStatsPanel.module.css'

const SCOPE_LABELS: Record<string, string> = {
  country: 'Country',
  region: 'Region',
  district: 'District',
  county: 'County',
  sub_county: 'Sub-county',
  parish: 'Parish',
  village: 'Village',
}

function formatDate(iso: string | null): string {
  if (!iso) return '—'
  const d = new Date(iso)
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

function isEmptyStats(stats: AdminStats): boolean {
  // Treat panel as truly empty only when there is no road data at all.
  // Districts that have roads but no surveys should still show basic stats.
  return stats.total_segments === 0 && stats.total_length_m === 0
}

function pciColor(pci: number): string {
  if (pci >= 71) return 'var(--good, #1A5C2A)'
  if (pci >= 56) return 'var(--fair, #B8940A)'
  if (pci >= 41) return 'var(--poor, #C8102E)'
  return 'var(--very-poor, #7B0020)'
}

function pciConditionLabel(pci: number): string {
  if (pci >= 71) return 'Good condition'
  if (pci >= 56) return 'Fair condition'
  if (pci >= 41) return 'Poor condition'
  return 'Very poor condition'
}

export function DistrictStatsPanel() {
  const scope = useMapStore((s) => getScope(s))
  const [collapsed, setCollapsed] = useState(false)
  const level = scope ? scope.level : 'country'
  const scopeId = scope?.id ?? null
  const levelHasStats = level !== 'village'
  const isVillage = scope?.level === 'village'

  const { data: scopeName } = useQuery(
    ['scope-name', level, scopeId],
    async () => {
      if (!scopeId) return 'Uganda'
      if (level === 'district') {
        const d = await getDistrict(scopeId)
        return `${d.name} District`
      }
      if (level === 'region') {
        const r = await getRegion(scopeId)
        return r.name
      }
      if (level === 'county') {
        const c = await getCounty(scopeId)
        return c.name
      }
      if (level === 'sub_county') {
        const s = await getSubCounty(scopeId)
        return s.name
      }
      if (level === 'parish') {
        const p = await getParish(scopeId)
        return p.name
      }
      return SCOPE_LABELS[level] ?? 'Scope'
    },
    { enabled: !!scopeId }
  )

  const { data: stats, isLoading, error } = useQuery(
    ['admin-stats', level, scopeId],
    () => getAdminStats(level, scopeId),
    { enabled: levelHasStats, retry: false }
  )

  const title = SCOPE_LABELS[level] ?? 'Key stats'

  if (isVillage) {
    return (
      <div className={styles.panel}>
        <div className={styles.header}>
          <h3 className={styles.districtName}>Village</h3>
          <p className={styles.keyStatsLabel}>KEY STATS</p>
        </div>
        <div className={styles.body}>
          <p className={styles.muted}>Road stats at parish level.</p>
        </div>
      </div>
    )
  }

  return (
    <div className={`${styles.panel} ${collapsed ? styles.panelCollapsed : ''}`}>
      <button
        type="button"
        className={styles.titleRow}
        onClick={(e) => {
          e.preventDefault()
          e.stopPropagation()
          setCollapsed((c) => !c)
        }}
        aria-expanded={!collapsed}
        aria-label={collapsed ? 'Expand key stats' : 'Collapse key stats'}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          <h3 className={styles.districtName}>{scopeName ?? title}</h3>
          <p className={styles.keyStatsLabel}>KEY STATS</p>
        </div>
        <span className={styles.collapseIcon} aria-hidden>
          {collapsed ? '▼' : '▲'}
        </span>
      </button>
      {!collapsed && (
        <div className={styles.body}>
          {isLoading && (
            <>
              <div className={styles.skeleton} style={{ width: '60%', marginBottom: 12 }} />
              <div className={styles.skeleton} style={{ width: '80%', marginBottom: 8 }} />
              <div className={styles.skeleton} style={{ width: '40%', marginBottom: 8 }} />
            </>
          )}
          {error && <p className={styles.error}>Could not load statistics. Backend offline?</p>}
          {stats && isEmptyStats(stats) && (
            <EmptyState scopeName={scopeName ?? title} />
          )}
          {stats && !isEmptyStats(stats) && <StatsContent stats={stats} />}
        </div>
      )}
    </div>
  )
}

function EmptyState({ scopeName }: { scopeName: string }) {
  const navigate = useNavigate()
  return (
    <div className={styles.emptyState}>
      <div className={styles.emptyIcon}>📡</div>
      <p className={styles.emptyTitle}>No road data for this area</p>
      <p className={styles.emptyDesc}>
        Road network data has not been loaded for {scopeName} yet.
      </p>
      <div className={styles.emptyActions}>
        <button
          type="button"
          className={`${styles.emptyBtn} ${styles.emptyBtnPrimary}`}
          onClick={() => navigate('/surveys')}
        >
          + Start Survey
        </button>
        <button
          type="button"
          className={`${styles.emptyBtn} ${styles.emptyBtnSecondary}`}
          onClick={() => navigate('/maintenance')}
        >
          Import Data
        </button>
      </div>
    </div>
  )
}

function StatsContent({ stats }: { stats: AdminStats }) {
  const navigate = useNavigate()
  const totalKm = (stats.total_length_m / 1000).toFixed(1)
  const avgPci = stats.condition.avg_pci
  const hasCondition = stats.condition.surveyed_count > 0
  const veryPoorPct = Math.max(0, 100 - stats.condition.good_pct - stats.condition.fair_pct - stats.condition.poor_pct)

  return (
    <>
      <div className={styles.section}>
        <p className={styles.bigValue}>{stats.total_segments.toLocaleString()}</p>
        <p className={styles.bigLabel}>Total road segments</p>
        <p className={styles.bigValue}>{totalKm} km</p>
        <p className={styles.bigLabel}>Total road length</p>
      </div>

      <div className={styles.section}>
        <p className={styles.legendTitle}>BY SURFACE</p>
        <div className={styles.barWrap}>
          <div className={styles.barRow}>
            <div className={styles.barTrack}>
              <div
                className={`${styles.barFill} ${styles.barCyan}`}
                style={{ width: `${stats.by_surface.paved_pct}%` }}
              />
            </div>
            <span>Paved {stats.by_surface.paved_pct}% ({stats.by_surface.paved_km.toFixed(1)} km)</span>
          </div>
          <div className={styles.barRow}>
            <div className={styles.barTrack}>
              <div
                className={`${styles.barFill} ${styles.barAmber}`}
                style={{ width: `${stats.by_surface.unpaved_pct}%` }}
              />
            </div>
            <span>Unpaved {stats.by_surface.unpaved_pct}% ({stats.by_surface.unpaved_km.toFixed(1)} km)</span>
          </div>
        </div>
      </div>

      <div className={styles.section}>
        <p className={styles.legendTitle}>CONDITION (PCI)</p>
        {hasCondition ? (
          <>
            <div className={styles.barWrap}>
              <div className={styles.barRow}>
                <div className={styles.barRowLabel}>
                  <span>Good 71–100</span>
                  <span className={stats.condition.good_pct === 0 ? styles.mutedPct : undefined}>{stats.condition.good_pct}%</span>
                </div>
                <div className={styles.barTrack}>
                  <div
                    className={`${styles.barFill} ${styles.barGreen}`}
                    style={{ width: `${stats.condition.good_pct}%` }}
                  />
                </div>
              </div>
              <div className={styles.barRow}>
                <div className={styles.barRowLabel}>
                  <span>Fair 56–70</span>
                  <span className={stats.condition.fair_pct === 0 ? styles.mutedPct : undefined}>{stats.condition.fair_pct}%</span>
                </div>
                <div className={styles.barTrack}>
                  <div
                    className={`${styles.barFill} ${styles.barAmber}`}
                    style={{ width: `${stats.condition.fair_pct}%` }}
                  />
                </div>
              </div>
              <div className={styles.barRow}>
                <div className={styles.barRowLabel}>
                  <span>Poor 41–55</span>
                  <span className={stats.condition.poor_pct === 0 ? styles.mutedPct : undefined}>{stats.condition.poor_pct}%</span>
                </div>
                <div className={styles.barTrack}>
                  <div
                    className={`${styles.barFill} ${styles.barRed}`}
                    style={{ width: `${stats.condition.poor_pct}%` }}
                  />
                </div>
              </div>
              <div className={styles.barRow}>
                <div className={styles.barRowLabel}>
                  <span>Very Poor 0–40</span>
                  <span className={veryPoorPct === 0 ? styles.mutedPct : undefined}>{veryPoorPct}%</span>
                </div>
                <div className={styles.barTrack}>
                  <div
                    className={`${styles.barFill} ${styles.barVeryPoor}`}
                    style={{ width: `${veryPoorPct}%` }}
                  />
                </div>
              </div>
            </div>
            <div className={styles.pciAvgSection}>
              <p className={styles.pciAvg} style={{ color: pciColor(avgPci) }}>
                PCI {Math.round(avgPci)}
              </p>
              <p className={styles.pciAvgLabel}>District average · {pciConditionLabel(avgPci)}</p>
            </div>
          </>
        ) : (
          <p className={styles.muted}>
            No condition surveys have been recorded for this area yet.
          </p>
        )}
      </div>

      <div className={styles.section}>
        <p className={styles.legendTitle}>STRUCTURES</p>
        <div className={styles.structuresGrid}>
          <div className={styles.structuresCell}>
            <span className={styles.structuresCellValue}>{stats.structures.bridges}</span>
            <span className={styles.structuresCellLabel}>Bridges</span>
          </div>
          <div className={styles.structuresCell}>
            <span className={styles.structuresCellValue}>{stats.structures.culverts}</span>
            <span className={styles.structuresCellLabel}>Culverts</span>
          </div>
          <div className={styles.structuresCell}>
            <span className={styles.structuresCellValue}>0</span>
            <span className={styles.structuresCellLabel}>Drifts</span>
          </div>
          <div className={styles.structuresCell}>
            <span className={styles.structuresCellValue}>0</span>
            <span className={styles.structuresCellLabel}>Crossings</span>
          </div>
        </div>
      </div>

      <a
        href="#"
        className={styles.reportLink}
        onClick={(e) => {
          e.preventDefault()
          navigate('/reports')
        }}
      >
        View Full Report →
      </a>
    </>
  )
}
