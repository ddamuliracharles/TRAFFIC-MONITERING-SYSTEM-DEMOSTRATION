import styles from './Footer.module.css'

const VERSION = '1.0.0'
const LAST_UPDATED = 'March 2026'
const COAT_OF_ARMS_SRC = '/coat-of-arms.png'

export function Footer() {
  return (
    <footer className={styles.footer} role="contentinfo">
      <div className={styles.flagStripe} aria-hidden>
        <span className={styles.stripeBlack} />
        <span className={styles.stripeYellow} />
        <span className={styles.stripeRed} />
      </div>
      <div className={styles.inner}>
        <div className={styles.left}>
          <img src={COAT_OF_ARMS_SRC} alt="Coat of arms of Uganda" className={styles.crestImg} />
          <div className={styles.orgLine}>
            <span className={styles.org}>Ministry of Works and Transport</span>
            <span className={styles.sep}>·</span>
            <span className={styles.republic}>Republic of Uganda</span>
          </div>
        </div>
        <span className={styles.sep}>·</span>
        <div className={styles.center}>
          <span className={styles.meta}>v{VERSION}</span>
          <span className={styles.sep}>·</span>
          <span className={styles.meta}>Last updated {LAST_UPDATED}</span>
        </div>
        <span className={styles.sep}>·</span>
        <div className={styles.right}>
          <a href="https://www.gov.ug" target="_blank" rel="noopener noreferrer" className={styles.link}>gov.ug</a>
          <span className={styles.copyright}>© 2026 Government of Uganda</span>
        </div>
      </div>
    </footer>
  )
}
