import { Link } from 'react-router';
import { eventFormUrl } from 'utils/eventFormUrl';
import hostStyles from '../Host.module.css';
import styles from './EventForm.module.css';
import { useEventForm } from './EventFormContext';
import { stepsFor } from './steps';

/** Whether the host's latest edits are saved, always in view above the steps. */
export const SavingStatus = ({ onTryAgain }: { onTryAgain: () => void }) => {
    const { saving } = useEventForm();
    const savedText = useSavedText();

    if (saving.state === 'gone') {
        return (
            <div className={styles.saveFailed} role="alert">
                <p>
                    This Draft Event is gone, so your changes can't be saved. It may have been published or deleted
                    somewhere else.
                </p>
                <Link to={eventFormUrl()} className={hostStyles.externalLink}>
                    Start a new event
                </Link>
            </div>
        );
    }
    if (saving.state === 'failed') {
        return (
            <div className={styles.saveFailed} role="alert">
                <p>
                    Your latest changes aren't saved.{' '}
                    {saving.willRetry ? "We'll keep trying, so leave this page open." : saving.message}
                </p>
                <button type="button" className={`${hostStyles.ghostBtn} ${hostStyles.smallBtn}`} onClick={onTryAgain}>
                    Try again now
                </button>
            </div>
        );
    }
    return (
        <p className={styles.saveStatus} role="status">
            {saving.state === 'saving' ? 'Saving…' : savedText}
        </p>
    );
};

const useSavedText = (): string => {
    const { form, draftId, hasUnsavedEdits, problems } = useEventForm();
    if (!draftId) return 'Nothing is saved until you press Next.';
    const steps = stepsFor(form).filter(({ fields }) => fields.some((field) => problems[field]));
    if (steps.length > 0) return `Not everything in ${steps.map(({ title }) => title).join(' and ')} is saved yet.`;
    return hasUnsavedEdits ? 'Unsaved changes' : 'All changes saved';
};
