/**
 * Government of Uganda flag stripe — below nav bar, above filter bar / content.
 * Black / yellow / red stripes with centered coat of arms.
 */
import styles from './IdentityStrip.module.css'

const COAT_OF_ARMS_SRC = '/coat-of-arms.png'

export function IdentityStrip() {
  return (
    <div className={styles.strip} role="banner" aria-label="Government of Uganda">
      <div className={styles.layerBlack} />
      <div className={styles.layerYellow} />
      <div className={styles.layerRed} />
      <div className={styles.crestWrap}>
        <div className={styles.crestCircle}>
          <img
            src={COAT_OF_ARMS_SRC}
            alt="Coat of arms of Uganda"
            className={styles.crestImg}
          />
        </div>
      </div>
    </div>
  )
}
