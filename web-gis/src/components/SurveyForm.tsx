import { useState } from 'react'
import { createSurvey } from '../api/client'
import styles from '../pages/SurveysPage.module.css'

const SURFACE_EROSION_OPTIONS = ['None', 'Slight', 'Moderate', 'Severe']
const SURVEY_METHOD_OPTIONS = ['Visual', 'Vehicle Sensor', 'Drone', 'Manual']
const POTHOLE_SEVERITY_OPTIONS = ['Low', 'Medium', 'High']

export interface SurveyFormProps {
  initialSegmentId?: string | null
  onSuccess?: () => void
  onCancel?: () => void
}

export function SurveyForm({ initialSegmentId, onSuccess, onCancel }: SurveyFormProps) {
  const [segmentId, setSegmentId] = useState(initialSegmentId ?? '')
  const [surveyDate, setSurveyDate] = useState(new Date().toISOString().slice(0, 10))
  const [pciScore, setPciScore] = useState<string>('')
  const [iriValue, setIriValue] = useState<string>('')
  const [potholeCount, setPotholeCount] = useState<string>('')
  const [potholeSeverity, setPotholeSeverity] = useState<string>('')
  const [ruttingDepthMm, setRuttingDepthMm] = useState<string>('')
  const [crackingPercent, setCrackingPercent] = useState<string>('')
  const [edgeFailurePercent, setEdgeFailurePercent] = useState<string>('')
  const [surfaceErosion, setSurfaceErosion] = useState<string>('')
  const [surveyorName, setSurveyorName] = useState<string>('')
  const [surveyorOrg, setSurveyorOrg] = useState<string>('')
  const [surveyMethod, setSurveyMethod] = useState<string>('')
  const [surveyNotes, setSurveyNotes] = useState<string>('')
  const [error, setError] = useState<string>('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!segmentId.trim()) {
      setError('Segment ID is required')
      return
    }
    setSubmitting(true)
    try {
      await createSurvey({
        segment_id: segmentId.trim(),
        survey_date: surveyDate,
        pci_score: pciScore === '' ? undefined : parseInt(pciScore, 10),
        iri_value: iriValue === '' ? undefined : parseFloat(iriValue),
        pothole_count: potholeCount === '' ? undefined : parseInt(potholeCount, 10),
        pothole_severity: potholeSeverity || undefined,
        rutting_depth_mm: ruttingDepthMm === '' ? undefined : parseFloat(ruttingDepthMm),
        cracking_percent: crackingPercent === '' ? undefined : parseFloat(crackingPercent),
        edge_failure_percent: edgeFailurePercent === '' ? undefined : parseFloat(edgeFailurePercent),
        surface_erosion: surfaceErosion || undefined,
        surveyor_name: surveyorName || undefined,
        surveyor_org: surveyorOrg || undefined,
        survey_method: surveyMethod || undefined,
        survey_notes: surveyNotes || undefined,
      })
      onSuccess?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit survey')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className={styles.formCard}>
      <h2>New condition survey</h2>
      <form onSubmit={handleSubmit} className={styles.form}>
        <label>
          Segment ID (UUID) *
          <input
            type="text"
            value={segmentId}
            onChange={(e) => setSegmentId(e.target.value)}
            placeholder="e.g. from map or pending list"
            className={styles.input}
            required
          />
        </label>
        <label>
          Survey date *
          <input
            type="date"
            value={surveyDate}
            onChange={(e) => setSurveyDate(e.target.value)}
            className={styles.input}
            required
          />
        </label>
        <label>
          PCI score (0–100)
          <input
            type="number"
            min={0}
            max={100}
            value={pciScore}
            onChange={(e) => setPciScore(e.target.value)}
            placeholder="Optional"
            className={styles.input}
          />
        </label>
        <label>
          IRI value (m/km)
          <input
            type="number"
            step="0.1"
            value={iriValue}
            onChange={(e) => setIriValue(e.target.value)}
            placeholder="Optional"
            className={styles.input}
          />
        </label>
        <label>
          Pothole count
          <input
            type="number"
            min={0}
            value={potholeCount}
            onChange={(e) => setPotholeCount(e.target.value)}
            className={styles.input}
          />
        </label>
        <label>
          Pothole severity
          <select value={potholeSeverity} onChange={(e) => setPotholeSeverity(e.target.value)} className={styles.select}>
            <option value="">—</option>
            {POTHOLE_SEVERITY_OPTIONS.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        </label>
        <label>
          Rutting depth (mm)
          <input
            type="number"
            step="0.1"
            value={ruttingDepthMm}
            onChange={(e) => setRuttingDepthMm(e.target.value)}
            className={styles.input}
          />
        </label>
        <label>
          Cracking (%)
          <input
            type="number"
            step="0.1"
            min={0}
            max={100}
            value={crackingPercent}
            onChange={(e) => setCrackingPercent(e.target.value)}
            className={styles.input}
          />
        </label>
        <label>
          Edge failure (%)
          <input
            type="number"
            step="0.1"
            min={0}
            max={100}
            value={edgeFailurePercent}
            onChange={(e) => setEdgeFailurePercent(e.target.value)}
            className={styles.input}
          />
        </label>
        <label>
          Surface erosion
          <select value={surfaceErosion} onChange={(e) => setSurfaceErosion(e.target.value)} className={styles.select}>
            <option value="">—</option>
            {SURFACE_EROSION_OPTIONS.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        </label>
        <label>
          Survey method
          <select value={surveyMethod} onChange={(e) => setSurveyMethod(e.target.value)} className={styles.select}>
            <option value="">—</option>
            {SURVEY_METHOD_OPTIONS.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        </label>
        <label>
          Surveyor name
          <input type="text" value={surveyorName} onChange={(e) => setSurveyorName(e.target.value)} className={styles.input} />
        </label>
        <label>
          Surveyor organisation
          <input type="text" value={surveyorOrg} onChange={(e) => setSurveyorOrg(e.target.value)} className={styles.input} />
        </label>
        <label>
          Notes
          <textarea
            value={surveyNotes}
            onChange={(e) => setSurveyNotes(e.target.value)}
            className={styles.input}
            rows={3}
          />
        </label>
        {error && <p className={styles.error}>{error}</p>}
        <div className={styles.formActions}>
          <button type="submit" className={styles.btn} disabled={submitting}>
            {submitting ? 'Submitting…' : 'Submit survey'}
          </button>
          {onCancel && (
            <button type="button" className={styles.btnSecondary} onClick={onCancel}>
              Cancel
            </button>
          )}
        </div>
      </form>
    </div>
  )
}
