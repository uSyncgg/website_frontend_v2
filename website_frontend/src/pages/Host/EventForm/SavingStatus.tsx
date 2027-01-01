import { Link } from 'react-router';
import { createEventUrl } from 'routes/routePaths';
import hostStyles from '../Host.module.css';
import styles from './EventForm.module.css';
import { useEventForm } from './EventFormContext';
import { useEventSteps } from './EventStepsContext';
import { FailedNotice } from './FailedNotice';

/** Whether the host's latest edits are saved, always in view above the steps. */
export const SavingStatus = ({ onTryAgain }: { onTryAgain: () => void }) => {
    const { saving } = useEventForm();
    const savedText = useSavedText();

    if (saving.state === 'gone') {
        return (
            <div className={styles.failed} role="alert">
                <p>
                    This Draft Event is gone, so your changes can't be saved. It may have been published or deleted
                    somewhere else.
                </p>
                <Link to={createEventUrl()} className={hostStyles.externalLink}>
                    Start a new event
                </Link>
            </div>
        );
    }
    if (saving.state === 'failed') {
        return (
            <FailedNotice onTryAgain={onTryAgain}>
                Your latest changes aren't saved.{' '}
                {saving.willRetry ? "We'll keep trying, so leave this page open." : saving.message}
            </FailedNotice>
        );
    }
    return (
        <p className={styles.saveStatus} role="status">
            {saving.state === 'saving' ? 'Saving…' : savedText}
        </p>
    );
};

const useSavedText = (): string => {
    const { steps } = useEventSteps();
    const { draftId, hasUnsavedEdits, problems } = useEventForm();
    if (!draftId) return 'Nothing is saved until you press Next.';
    const unsavedSteps = steps.filter(({ fields }) => fields.some((field) => problems[field]));
    if (unsavedSteps.length > 0)
        return `Not everything in ${unsavedSteps.map(({ title }) => title).join(' and ')} is saved yet.`;
    return hasUnsavedEdits ? 'Unsaved changes' : 'All changes saved';
};
