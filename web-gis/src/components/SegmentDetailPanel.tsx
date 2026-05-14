import { useQuery, useQueryClient } from 'react-query'
import { useNavigate } from 'react-router-dom'
import { useMapStore } from '../stores/mapStore'
import { getRoad, updateRoad } from '../api/client'
import { useAuthStore } from '../stores/authStore'
import { formatDate } from '../utils/format'
import styles from './SegmentDetailPanel.module.css'

const API_URL = import.meta.env.VITE_API_URL || ''

function pciColor(pci: number | null | undefined): string {
  if (pci == null) return '#d1d5db'
  if (pci >= 86) return '#16a34a'
  if (pci >= 71) return '#84cc16'
  if (pci >= 56) return '#eab308'
  if (pci >= 41) return '#f97316'
  if (pci >= 26) return '#ef4444'
  return '#7f1d1d'
}

function pciRating(pci: number | null | undefined): string {
  if (pci == null) return 'No survey'
  if (pci >= 86) return 'Very Good'
  if (pci >= 71) return 'Good'
  if (pci >= 56) return 'Fair'
  if (pci >= 41) return 'Poor'
  if (pci >= 26) return 'Very Poor'
  return 'Failed'
}

export function SegmentDetailPanel() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const selectedId = useMapStore((s) => s.selectedRoadSegmentId)
  const setSelectedId = useMapStore((s) => s.setSelectedRoadSegmentId)
  const user = useAuthStore((s) => s.user)
  const canEditAttributes = user?.role === 'System Admin' || user?.role === 'District Engineer'
  const { data: road, isLoading, error } = useQuery(
    ['road', selectedId],
    () => getRoad(selectedId!),
    { enabled: !!selectedId }
  )

  if (!selectedId) return null

  const r = road as Record<string, unknown> | undefined
  const cond = r?.latest_condition as Record<string, unknown> | undefined
  const lastMaint = r?.last_maintenance as Record<string, unknown> | undefined
  const structs = r?.structures as { bridges?: number; culverts?: number } | undefined
  const maintCount = (r?.maintenance_count as number) ?? 0
  const pci = cond?.pci_score as number | null | undefined

  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [editRoadName, setEditRoadName] = useState<string>(() => String(r?.road_name ?? ''))
  const [editRoadNumber, setEditRoadNumber] = useState<string>(() => String(r?.road_number ?? ''))
  const [editRoadClass, setEditRoadClass] = useState<string>(() => String(r?.road_class ?? ''))
  const [editOwnership, setEditOwnership] = useState<string>(() => String(r?.ownership ?? ''))
  const [editSurface, setEditSurface] = useState<string>(() => String(r?.surface_type ?? ''))

  const startEditing = () => {
    setEditRoadName(String(r?.road_name ?? ''))
    setEditRoadNumber(String(r?.road_number ?? ''))
    setEditRoadClass(String(r?.road_class ?? ''))
    setEditOwnership(String(r?.ownership ?? ''))
    setEditSurface(String(r?.surface_type ?? ''))
    setFormError(null)
    setEditing(true)
  }

  const cancelEditing = () => {
    setEditing(false)
    setFormError(null)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedId) return
    setSaving(true)
    setFormError(null)
    try {
      await updateRoad(selectedId, {
        road_name: editRoadName.trim() || null,
        road_number: editRoadNumber.trim() || null,
        road_class: editRoadClass as string,
        ownership: editOwnership.trim() || null,
        surface_type: editSurface.trim() || null,
      })
      await queryClient.invalidateQueries(['road', selectedId])
      setEditing(false)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save changes')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <h2 className={styles.title}>{String(r?.road_name || r?.segment_code || 'Segment')}</h2>
        <button type="button" className={styles.closeBtn} onClick={() => setSelectedId(null)} aria-label="Close">
          ×
        </button>
      </div>
      <div className={styles.body}>
        {isLoading && <p className={styles.muted}>Loading…</p>}
        {error && <p className={styles.error}>Could not load segment.</p>}
        {r && (
          <>
            <div className={styles.section}>
              <div className={styles.sectionHeader}>
                <h3 className={styles.sectionTitle}>Identity</h3>
                {canEditAttributes && !editing && (
                  <button type="button" className={styles.editBtn} onClick={startEditing}>
                    Edit
                  </button>
                )}
              </div>
              {!editing && (
                <>
                  <div className={styles.row}><span className={styles.label}>Segment</span><span>{String(r.segment_code)}</span></div>
                  <div className={styles.row}><span className={styles.label}>Road name</span><span>{String(r.road_name || '—')}</span></div>
                  <div className={styles.row}><span className={styles.label}>Road number</span><span>{String(r.road_number || '—')}</span></div>
                  <div className={styles.row}><span className={styles.label}>Class</span><span>{String(r.road_class)} — {String(r.road_class) === 'A' ? 'National' : r.road_class === 'B' ? 'Regional' : r.road_class === 'C' ? 'District' : 'Community'}</span></div>
                  <div className={styles.row}><span className={styles.label}>Ownership</span><span>{String(r.ownership || '—')}</span></div>
                  <div className={styles.row}><span className={styles.label}>Length</span><span>{r.length_m ? `${(Number(r.length_m) / 1000).toFixed(2)} km` : '—'}</span></div>
                  <div className={styles.row}><span className={styles.label}>Gazette</span><span>{r.gazette_status ? '✅ Gazetted' : '—'}</span></div>
                </>
              )}
              {canEditAttributes && editing && (
                <form onSubmit={handleSave} className={styles.editForm}>
                  <div className={styles.row}>
                    <span className={styles.label}>Road name</span>
                    <input
                      type="text"
                      className={styles.input}
                      value={editRoadName}
                      onChange={(e) => setEditRoadName(e.target.value)}
                    />
                  </div>
                  <div className={styles.row}>
                    <span className={styles.label}>Road number</span>
                    <input
                      type="text"
                      className={styles.input}
                      value={editRoadNumber}
                      onChange={(e) => setEditRoadNumber(e.target.value)}
                    />
                  </div>
                  <div className={styles.row}>
                    <span className={styles.label}>Class</span>
                    <select
                      className={styles.input}
                      value={editRoadClass}
                      onChange={(e) => setEditRoadClass(e.target.value)}
                    >
                      <option value="">—</option>
                      <option value="A">Class A — National</option>
                      <option value="B">Class B — Regional</option>
                      <option value="C">Class C — District</option>
                      <option value="D">Class D — Community</option>
                      <option value="Urban">Urban</option>
                      <option value="Village">Village / Track</option>
                    </select>
                  </div>
                  <div className={styles.row}>
                    <span className={styles.label}>Ownership</span>
                    <input
                      type="text"
                      className={styles.input}
                      value={editOwnership}
                      onChange={(e) => setEditOwnership(e.target.value)}
                      placeholder="e.g. UNRA, District, Municipal"
                    />
                  </div>
                  <div className={styles.row}>
                    <span className={styles.label}>Surface</span>
                    <input
                      type="text"
                      className={styles.input}
                      value={editSurface}
                      onChange={(e) => setEditSurface(e.target.value)}
                      placeholder="e.g. Asphalt, Gravel, Earth"
                    />
                  </div>
                  {formError && <p className={styles.error}>{formError}</p>}
                  <div className={styles.editActions}>
                    <button type="submit" className={styles.actionBtn} disabled={saving}>
                      {saving ? 'Saving…' : 'Save'}
                    </button>
                    <button type="button" className={styles.linkBtn} onClick={cancelEditing}>
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
            <div className={styles.section}>
              <h3 className={styles.sectionTitle}>Location</h3>
              <div className={styles.row}><span className={styles.label}>Region</span><span>{String(r.region_name || '—')}</span></div>
              <div className={styles.row}><span className={styles.label}>District</span><span>{String(r.district_name || '—')}</span></div>
              <div className={styles.row}><span className={styles.label}>Sub-county</span><span>{String(r.sub_county_name || '—')}</span></div>
              <div className={styles.row}><span className={styles.label}>Parish</span><span>{String(r.parish_name || '—')}</span></div>
            </div>
            <div className={styles.section}>
              <h3 className={styles.sectionTitle}>Physical</h3>
              <div className={styles.row}><span className={styles.label}>Surface</span><span>{String(r.surface_type || '—')}</span></div>
              <div className={styles.row}><span className={styles.label}>Width</span><span>{r.carriageway_width_m && r.number_of_lanes ? `${r.carriageway_width_m} m (${r.number_of_lanes} lanes)` : '—'}</span></div>
              <div className={styles.row}><span className={styles.label}>Shoulder</span><span>{r.shoulder_type && r.shoulder_width_m ? `${r.shoulder_type}, ${r.shoulder_width_m} m` : String(r.shoulder_type || '—')}</span></div>
              <div className={styles.row}><span className={styles.label}>Terrain</span><span>{String(r.terrain_class || '—')}</span></div>
              <div className={styles.row}><span className={styles.label}>Max axle load</span><span>{r.max_axle_load_tonnes ? `${r.max_axle_load_tonnes} tonnes` : '—'}</span></div>
            </div>
            <div className={styles.section}>
              <h3 className={styles.sectionTitle}>Condition</h3>
              <div className={styles.pciBarWrap}>
                <div className={styles.pciBar} style={{ width: `${pci ?? 0}%`, background: pciColor(pci) }} />
                <span className={styles.pciValue}>{pci ?? '—'}</span>
              </div>
              <div className={styles.row}><span className={styles.label}>PCI score</span><span style={{ color: pciColor(pci) }}>{pci != null ? `${pci} — ${pciRating(pci)}` : 'No survey'}</span></div>
              <div className={styles.row}><span className={styles.label}>IRI</span><span>{cond?.iri_value != null ? `${cond.iri_value} m/km` : '—'}</span></div>
              <div className={styles.row}><span className={styles.label}>Potholes</span><span>{cond?.pothole_count != null ? `${cond.pothole_count}${cond.pothole_severity ? ` (${cond.pothole_severity})` : ''}` : '—'}</span></div>
              <div className={styles.row}><span className={styles.label}>Rutting</span><span>{cond?.rutting_depth_mm != null ? `${cond.rutting_depth_mm} mm` : '—'}</span></div>
              <div className={styles.row}><span className={styles.label}>Last survey</span><span>{formatDate(cond?.survey_date as string)}</span></div>
              <div className={styles.row}><span className={styles.label}>Surveyor</span><span>{String(cond?.surveyor_name || '—')}</span></div>
            </div>
            <div className={styles.section}>
              <h3 className={styles.sectionTitle}>Risk</h3>
              <div className={styles.row}><span className={styles.label}>Flood risk</span><span>{String(r.flood_risk || '—')}</span></div>
              <div className={styles.row}><span className={styles.label}>Impassable months</span><span>{Array.isArray(r.months_impassable) && r.months_impassable.length ? r.months_impassable.join(', ') : '—'}</span></div>
              <div className={styles.row}><span className={styles.label}>Soil type</span><span>{String(r.soil_type || '—')}</span></div>
            </div>
            <div className={styles.section}>
              <h3 className={styles.sectionTitle}>Maintenance history</h3>
              <div className={styles.row}><span className={styles.label}>Last works</span><span>{lastMaint?.intervention_type ? `${String(lastMaint.intervention_type)} — ${formatDate(lastMaint.completion_date as string)}` : '—'}</span></div>
              <div className={styles.row}><span className={styles.label}>Total interventions</span><span>{maintCount}</span></div>
              <button type="button" className={styles.linkBtn} onClick={() => navigate('/maintenance', { state: { segmentId: selectedId, openInterventionForm: true } })}>View full history →</button>
            </div>
            <div className={styles.section}>
              <h3 className={styles.sectionTitle}>Structures on segment</h3>
              <div className={styles.row}><span className={styles.label}>Bridges</span><span>{structs?.bridges ?? 0}</span></div>
              <div className={styles.row}><span className={styles.label}>Culverts</span><span>{structs?.culverts ?? 0}</span></div>
            </div>
            <div className={styles.actions}>
              <button type="button" className={styles.actionBtn} onClick={() => navigate('/surveys', { state: { segmentId: selectedId } })}>📋 Record Survey</button>
              <button type="button" className={styles.actionBtn} onClick={() => navigate('/maintenance', { state: { segmentId: selectedId, openInterventionForm: true } })}>🔧 Log Maintenance</button>
              <button type="button" className={styles.actionBtn} onClick={() => window.open(`${API_URL}/api/v1/reports/segment/${selectedId}`, '_blank')}>📄 Export PDF</button>
              <button type="button" className={styles.actionBtn} onClick={() => navigate('/reports')}>📊 Full Report</button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
