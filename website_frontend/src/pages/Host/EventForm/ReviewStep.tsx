import { canHostBrackets } from 'utils/profiles';
import hostStyles from '../Host.module.css';
import styles from './EventForm.module.css';
import { BracketHostingOff } from './BracketHostingOff';
import { useEventForm } from './EventFormContext';
import { isChanging } from './eventFormSession';
import { useEventSteps } from './EventStepsContext';
import { FailedNotice } from './FailedNotice';
import { ProblemList } from './ProblemList';
import { StepSummaries } from './StepSummaries';
import { GuaranteeNotice } from './WalletCover';

/** What's still in the way, everything the host entered, and publishing it. */
export const ReviewStep = () => (
    <>
        <Problems />
        <StepSummaries />
        <Publish />
    </>
);

const Problems = () => {
    const { form, host, check, checkAgain, publishProblems } = useEventForm();
    const hasProblems = publishProblems.length > 0 || check.refusals.length > 0;
    return (
        <div className={hasProblems ? styles.problems : undefined}>
            {hasProblems && (
                <>
                    <ProblemList problems={publishProblems} refusals={check.refusals} />
                    {/* A refusal has no code, so what the account's own profile says is all there is to go by. */}
                    {form.hosting === 'hosted' && check.refusals.length > 0 && !canHostBrackets(host) && (
                        <p>
                            <BracketHostingOff />
                        </p>
                    )}
                </>
            )}
            <div className={hostStyles.muted} aria-live="polite">
                {check.state === 'checking' && 'Checking for anything missing…'}
                {check.state === 'checked' && !hasProblems && 'Nothing is missing. Your event is ready to publish.'}
                {check.state === 'none' && "We'll check for anything missing when you publish."}
            </div>
            {check.state === 'failed' && (
                <FailedNotice onTryAgain={checkAgain}>We couldn't check your event for anything missing.</FailedNotice>
            )}
        </div>
    );
};

const Publish = () => {
    const { form, check, publishing, publish, imageChanges } = useEventForm();
    const { admins } = useEventSteps();
    const isPublishing = publishing.state === 'publishing' || publishing.state === 'published';
    return (
        <div className={styles.publish}>
            {form.hosting === 'listed' && (
                <p className={hostStyles.preWrap}>
                    A listed event goes live at once: players can find it on uSync as soon as you publish it.
                </p>
            )}
            {form.hosting === 'hosted' && (
                <p className={hostStyles.preWrap}>
                    Publishing opens registration: players can enter as soon as you publish it.
                    {admins.players.length > 0 && ' Your event admins get their invites then too.'}
                </p>
            )}
            <GuaranteeNotice />
            {publishing.state === 'refused' && (
                <p className={hostStyles.fieldError} role="alert">
                    {publishing.message}
                </p>
            )}
            {/* An image still uploading could be refused, and the event would go out without it. Waiting for
                the check also keeps a double click on Next from publishing. */}
            <button
                type="button"
                className={hostStyles.primaryBtn}
                disabled={isPublishing || check.state === 'checking' || Object.values(imageChanges).some(isChanging)}
                onClick={() => void publish()}
            >
                {isPublishing ? 'Publishing…' : 'Publish'}
            </button>
        </div>
    );
};
