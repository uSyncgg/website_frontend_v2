import styles from './BannerTitle.module.css';
import { Link } from 'react-router';
import { EVENT_STAGE_LABELS } from 'utils/eventStage';

/**
 * @param {{
 *   path: string, verified?: boolean, stage?: import('types/api').ApiSchema<'LansOut'>['stage'],
 *   children: import('react').ReactNode,
 * }} props
 */
function BannerTitle({ path, verified, stage, children }) {
    return (
        <div className={styles.bannerTitle}>
            <Link to={path} className={styles.titleLink} onClick={(e) => e.stopPropagation()}>
                <h1>{children}</h1>
            </Link>
            {/* The lists leave out past and cancelled events, so "Upcoming" would only repeat what being listed says. */}
            {stage === 'underway' && <span className={styles.underwayPill}>{EVENT_STAGE_LABELS.underway}</span>}
            {verified === true && (
                <Link to="/more/verification" className={styles.verifiedPill} onClick={(e) => e.stopPropagation()}>
                    <span className={styles.checkBadge}>
                        <svg className={styles.verifiedIcon} viewBox="0 0 24 24" aria-hidden="true">
                            <polyline points="4,13 9,18 20,6" />
                        </svg>
                    </span>
                    Verified
                </Link>
            )}
        </div>
    );
}

export default BannerTitle;
