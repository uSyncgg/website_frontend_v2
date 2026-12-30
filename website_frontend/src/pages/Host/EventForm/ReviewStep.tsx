import { Link } from 'react-router';
import { eventFormUrl } from 'utils/eventFormUrl';
import { formatMoney } from 'utils/moneyFormat';
import { canHostBrackets } from 'utils/profiles';
import hostStyles from '../Host.module.css';
import styles from './EventForm.module.css';
import { BracketHostingOff } from './BracketHostingOff';
import { useEventForm } from './EventFormContext';
import { guaranteeToPay } from './eventForm';
import { isChanging } from './eventFormSession';
import { formField } from './publishProblems';
import { WalletCover } from './WalletCover';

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
    const { form, host, draftId, check, checkAgain, publishProblems } = useEventForm();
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
    const { form, admins, check, publishing, publish, imageChanges } = useEventForm();
    const guarantee = guaranteeToPay(form);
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
            {guarantee !== null && (
                <div>
                    <p className={hostStyles.preWrap}>
                        {`Publishing takes ${formatMoney(guarantee)} from your uSync wallet for your guaranteed prize. It's held for the event, and comes back if you cancel.`}
                    </p>
                    <WalletCover />
                </div>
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
