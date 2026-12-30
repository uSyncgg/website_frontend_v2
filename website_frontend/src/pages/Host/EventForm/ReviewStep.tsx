import { Link } from 'react-router';
import { eventFormUrl } from 'utils/eventFormUrl';
import hostStyles from '../Host.module.css';
import styles from './EventForm.module.css';
import { useEventForm } from './EventFormContext';
import { isChanging } from './eventFormSession';
import { formField } from './publishProblems';

/** What's still in the way, everything the host entered, and publishing it. */
export const ReviewStep = () => {
    const { steps, draftId } = useEventForm();
    return (
        <>
            <Problems />
            {steps.map(
                ({ name, title, Summary }) =>
                    Summary && (
                        <section key={name} aria-labelledby={`review-${name}`}>
                            <div className={styles.summaryHeader}>
                                <h3 id={`review-${name}`} className={styles.reviewTitle}>
                                    {title}
                                </h3>
                                <Link to={eventFormUrl({ draftId, step: name })} className={hostStyles.externalLink}>
                                    Edit <span className={styles.srOnly}>{title}</span>
                                </Link>
                            </div>
                            <dl className={`${hostStyles.detailList} ${styles.summary}`}>
                                <Summary />
                            </dl>
                        </section>
                    ),
            )}
            <Publish />
        </>
    );
};

const Problems = () => {
    const { draftId, check, checkAgain, publishProblems } = useEventForm();
    const hasProblems = publishProblems.length > 0 || check.refusals.length > 0;
    return (
        <div className={hasProblems ? styles.problems : undefined}>
            {hasProblems && (
                <>
                    <h3 className={styles.reviewTitle}>Fix these before you publish</h3>
                    <ul className={styles.refusals}>
                        {check.refusals.map((refusal) => (
                            <li key={refusal}>{refusal}</li>
                        ))}
                        {publishProblems.map(({ field, message, step }) => (
                            <li key={`${field} ${message}`}>
                                {step ? (
                                    <Link to={eventFormUrl({ draftId, step: step.name, field: formField(field) })}>
                                        {message}
                                    </Link>
                                ) : (
                                    message
                                )}
                            </li>
                        ))}
                    </ul>
                </>
            )}
            <div className={hostStyles.muted} aria-live="polite">
                {check.state === 'checking' && 'Checking for anything missing…'}
                {check.state === 'checked' && !hasProblems && 'Nothing is missing. Your event is ready to publish.'}
                {check.state === 'none' && "We'll check for anything missing when you publish."}
            </div>
            {check.state === 'failed' && (
                <div className={styles.saveFailed} role="alert">
                    <p>We couldn't check your event for anything missing.</p>
                    <button
                        type="button"
                        className={`${hostStyles.ghostBtn} ${hostStyles.smallBtn}`}
                        onClick={checkAgain}
                    >
                        Check again
                    </button>
                </div>
            )}
        </div>
    );
};

const Publish = () => {
    const { form, check, publishing, publish, imageChanges } = useEventForm();
    const isPublishing = publishing.state === 'publishing' || publishing.state === 'published';
    return (
        <div className={styles.publish}>
            {form.hosting === 'listed' && (
                <p className={hostStyles.preWrap}>
                    A listed event goes live at once: players can find it on uSync as soon as you publish it.
                </p>
            )}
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
