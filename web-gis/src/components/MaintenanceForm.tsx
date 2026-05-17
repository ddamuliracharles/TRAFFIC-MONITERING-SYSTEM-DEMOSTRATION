import { useState } from 'react'
import { createIntervention } from '../api/client'
import styles from '../pages/MaintenancePage.module.css'

const INTERVENTION_TYPES = [
  'Routine Grading',
  'Pothole Patching',
  'Regravelling',
  'Resealing',
  'Rehabilitation',
  'Reconstruction',
]
const INTERVENTION_STATUSES = ['Planned', 'Tendered', 'In Progress', 'Completed', 'Inspected', 'Defects Liability']

export interface MaintenanceFormProps {
  initialSegmentId?: string | null
  onSuccess?: () => void
  onCancel?: () => void
}

export function MaintenanceForm({ initialSegmentId, onSuccess, onCancel }: MaintenanceFormProps) {
  const [segmentId, setSegmentId] = useState(initialSegmentId ?? '')
  const [interventionType, setInterventionType] = useState(INTERVENTION_TYPES[0])
  const [interventionSubtype, setInterventionSubtype] = useState('')
  const [startDate, setStartDate] = useState('')
  const [completionDate, setCompletionDate] = useState('')
  const [contractorName, setContractorName] = useState('')
  const [contractValueUgx, setContractValueUgx] = useState('')
  const [actualCostUgx, setActualCostUgx] = useState('')
  const [fundingSource, setFundingSource] = useState('')
  const [worksDescription, setWorksDescription] = useState('')
  const [preWorksPci, setPreWorksPci] = useState('')
  const [postWorksPci, setPostWorksPci] = useState('')
  const [supervisingEngineer, setSupervisingEngineer] = useState('')
  const [status, setStatus] = useState('Planned')
  const [error, setError] = useState('')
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
      await createIntervention({
        segment_id: segmentId.trim(),
        intervention_type: interventionType,
        intervention_subtype: interventionSubtype || undefined,
        start_date: startDate || undefined,
        completion_date: completionDate || undefined,
        contractor_name: contractorName || undefined,
        contract_value_ugx: contractValueUgx ? parseInt(contractValueUgx, 10) : undefined,
        actual_cost_ugx: actualCostUgx ? parseInt(actualCostUgx, 10) : undefined,
        funding_source: fundingSource || undefined,
        works_description: worksDescription || undefined,
        pre_works_pci: preWorksPci ? parseInt(preWorksPci, 10) : undefined,
        post_works_pci: postWorksPci ? parseInt(postWorksPci, 10) : undefined,
        supervising_engineer: supervisingEngineer || undefined,
        status,
      })
      onSuccess?.()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to record intervention')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className={styles.result} style={{ maxWidth: 520 }}>
      <h2 style={{ fontSize: 16, marginBottom: 12 }}>Log maintenance intervention</h2>
      <form onSubmit={handleSubmit} className={styles.estimator}>
        <label>
          Segment ID (UUID) *
          <input type="text" value={segmentId} onChange={(e) => setSegmentId(e.target.value)} className={styles.input} required />
        </label>
        <label>
          Intervention type
          <select value={interventionType} onChange={(e) => setInterventionType(e.target.value)} className={styles.select}>
            {INTERVENTION_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </label>
        <label>
          Subtype <input type="text" value={interventionSubtype} onChange={(e) => setInterventionSubtype(e.target.value)} className={styles.input} placeholder="e.g. Pothole Patching" />
        </label>
        <label>
          Status
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={styles.select}>
            {INTERVENTION_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Start date <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={styles.input} />
        </label>
        <label>
          Completion date <input type="date" value={completionDate} onChange={(e) => setCompletionDate(e.target.value)} className={styles.input} />
        </label>
        <label>
          Contractor <input type="text" value={contractorName} onChange={(e) => setContractorName(e.target.value)} className={styles.input} />
        </label>
        <label>
          Contract value (UGX) <input type="number" value={contractValueUgx} onChange={(e) => setContractValueUgx(e.target.value)} className={styles.input} />
        </label>
        <label>
          Actual cost (UGX) <input type="number" value={actualCostUgx} onChange={(e) => setActualCostUgx(e.target.value)} className={styles.input} />
        </label>
        <label>
          Funding source <input type="text" value={fundingSource} onChange={(e) => setFundingSource(e.target.value)} className={styles.input} placeholder="e.g. GoU, World Bank" />
        </label>
        <label>
          Pre-works PCI <input type="number" min={0} max={100} value={preWorksPci} onChange={(e) => setPreWorksPci(e.target.value)} className={styles.input} />
        </label>
        <label>
          Post-works PCI <input type="number" min={0} max={100} value={postWorksPci} onChange={(e) => setPostWorksPci(e.target.value)} className={styles.input} />
        </label>
        <label>
          Supervising engineer <input type="text" value={supervisingEngineer} onChange={(e) => setSupervisingEngineer(e.target.value)} className={styles.input} />
        </label>
        <label>
          Works description
          <textarea value={worksDescription} onChange={(e) => setWorksDescription(e.target.value)} className={styles.input} rows={2} />
        </label>
        {error && <p style={{ color: '#f87171', fontSize: 13 }}>{error}</p>}
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="submit" className={styles.btn} disabled={submitting}>{submitting ? 'Saving…' : 'Save'}</button>
          {onCancel && <button type="button" className={styles.btnSecondary} onClick={onCancel}>Cancel</button>}
        </div>
      </form>
    </div>
  )
}
