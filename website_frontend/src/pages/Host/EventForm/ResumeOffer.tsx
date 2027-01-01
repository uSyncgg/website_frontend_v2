import { Link } from 'react-router';
import { createEventUrl } from 'routes/routePaths';
import type { DraftEvent } from 'services/eventDrafts';
import { draftEventName, timeLeftLabel } from 'utils/draftEvents';
import { formatDate } from 'utils/formatDate';
import hostStyles from '../Host.module.css';
import styles from './EventForm.module.css';

/** Above a new event, so a host doesn't start the same one again. */
export const ResumeOffer = ({ drafts }: { drafts: DraftEvent[] }) => (
    <section className={`${hostStyles.card} ${styles.resumeOffer}`} aria-labelledby="resume-offer">
        <h2 id="resume-offer" className={hostStyles.sectionTitle}>
            Finish a Draft Event instead?
        </h2>
        <ul>
            {drafts.map((draft) => (
                <li key={draft.id}>
                    <Link to={createEventUrl({ draftId: draft.id })} className={hostStyles.externalLink}>
                        {draftEventName(draft)}
                    </Link>
                    <span className={hostStyles.muted}>
                        Last edited {formatDate(draft.updatedAt)} · {timeLeftLabel(draft)}
                    </span>
                </li>
            ))}
        </ul>
    </section>
);
