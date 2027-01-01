import hostStyles from '../Host.module.css';
import { useEventFields } from '../EventForm/EventFieldsContext';
import styles from '../EventForm/EventForm.module.css';
import { useEventSteps } from '../EventForm/EventStepsContext';
import { ProblemList } from '../EventForm/ProblemList';
import { StepSummaries } from '../EventForm/StepSummaries';
import { GuaranteeNotice } from '../EventForm/WalletCover';
import { useOpenConversion } from './ConversionContext';
import { changedPrizeWarning } from './conversionForm';
import { ListedFeeBullets } from './ListedFeeBullets';

/** What's in the way, everything the host picked, what converting means, and doing it. */
export const ConversionReview = () => {
    const { whatIsWrong } = useOpenConversion();
    return (
        <>
            {whatIsWrong.length > 0 ? (
                <div className={styles.problems}>
                    <ProblemList problems={whatIsWrong} />
                </div>
            ) : (
                <p className={hostStyles.muted}>We'll check for anything missing when you convert.</p>
            )}
            <StepSummaries />
            <Convert />
        </>
    );
};

const Convert = () => {
    const { form } = useEventFields();
    const { admins } = useEventSteps();
    const { start, feeBullets, converting, convert } = useOpenConversion();
    const prizeWarning = changedPrizeWarning(start, feeBullets, form);
    const isConverting = converting.state === 'converting' || converting.state === 'converted';
    return (
        <div className={styles.publish}>
            <h3 className={styles.reviewTitle}>Before you convert</h3>
            <ul className={styles.refusals}>
                <li>You can't undo this.</li>
                <li>Teams who signed up somewhere else have to register again on uSync.</li>
                {prizeWarning && <li>{prizeWarning}</li>}
            </ul>
            <ListedFeeBullets intro="Your listing says this. Once it's converted, players no longer see it, and a prize it promises isn't kept:" />
            <p className={hostStyles.preWrap}>
                Converting opens registration: players can enter as soon as you convert it.
                {admins.players.length > 0 && ' Your event admins get their invites then too.'}
            </p>
            <GuaranteeNotice />
            {converting.state === 'refused' && (
                <p className={hostStyles.fieldError} role="alert">
                    {converting.message}
                </p>
            )}
            {/* A double click on Next ends on this button, and converting can't be undone. */}
            <button
                type="button"
                className={hostStyles.primaryBtn}
                disabled={isConverting}
                onClick={({ detail: clicks }) => {
                    if (clicks <= 1) void convert();
                }}
            >
                {isConverting ? 'Converting…' : 'Convert to Hosted'}
            </button>
        </div>
    );
};
