import { Tooltip } from './Tooltip'
import styles from './RoadClassBadge.module.css'

const CLASS_CONFIG: Record<string, { label: string; tip: string }> = {
  A: { label: 'A · National', tip: 'National Highway — trunk roads under UNRA.' },
  B: { label: 'B · Regional', tip: 'Regional Road — connects districts.' },
  C: { label: 'C · District', tip: 'District Road — district-level roads.' },
  D: { label: 'D · Community', tip: 'Community Road — local access.' },
  Urban: { label: 'Urban', tip: 'Urban street.' },
  Village: { label: 'Village', tip: 'Village track.' },
}

export function RoadClassBadge({ roadClass }: { roadClass: string }) {
  const config = CLASS_CONFIG[roadClass] ?? { label: roadClass, tip: '' }
  return (
    <Tooltip content={config.tip}>
      <span className={styles.badge} data-class={roadClass}>
        {config.label}
      </span>
    </Tooltip>
  )
}
