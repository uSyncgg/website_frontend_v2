import { StageChip } from 'pages/Host/hostShared';
import type { EventStage } from 'utils/eventStage';
import styles from './EventPage.module.css';

/** The event's stage, above an Event Page's cards. */
export const EventStageNotice = ({ stage }: { stage: EventStage }) => (
    <div className={styles.stage}>
        <StageChip stage={stage} />
        {stage === 'cancelled' && <p className={styles.cancelled}>This event was cancelled, so it won't take place.</p>}
    </div>
);
