import { Tooltip } from './Tooltip'
import styles from './PCIBadge.module.css'

export function pciBand(pci: number | null | undefined): 'good' | 'fair' | 'poor' | 'very-poor' | 'none' {
  if (pci == null) return 'none'
  if (pci >= 71) return 'good'
  if (pci >= 56) return 'fair'
  if (pci >= 41) return 'poor'
  return 'very-poor'
}

export function pciLabel(pci: number | null | undefined): string {
  if (pci == null) return 'No survey'
  if (pci >= 86) return 'Very Good'
  if (pci >= 71) return 'Good'
  if (pci >= 56) return 'Fair'
  if (pci >= 41) return 'Poor'
  if (pci >= 26) return 'Very Poor'
  return 'Failed'
}

const PCI_TOOLTIP = 'Pavement Condition Index (0–100): 71–100 Good, 56–70 Fair, 41–55 Poor, 0–40 Very Poor. Based on surface condition surveys.'

interface PCIBadgeProps {
  pci: number | null | undefined
  showValue?: boolean
}

export function PCIBadge({ pci, showValue = true }: PCIBadgeProps) {
  const band = pciBand(pci)
  const label = pciLabel(pci)
  if (band === 'none') {
    return (
      <Tooltip content={PCI_TOOLTIP}>
        <span className={styles.badge} data-band="none">No survey</span>
      </Tooltip>
    )
  }
  return (
    <Tooltip content={`${label}. ${PCI_TOOLTIP}`}>
      <span className={styles.badge} data-band={band}>
        {showValue && pci != null ? `${pci} · ${label}` : label}
      </span>
    </Tooltip>
  )
}
