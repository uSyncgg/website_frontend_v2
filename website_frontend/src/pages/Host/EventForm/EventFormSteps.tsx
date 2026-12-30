import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { eventFormUrl } from 'utils/eventFormUrl';
import type { OwnProfileSummary } from 'utils/profiles';
import hostStyles from '../Host.module.css';
import styles from './EventForm.module.css';
import { EventFormContext } from './EventFormContext';
import type { EventFormSession } from './eventFormSession';
import { fieldId } from './fields';
import { LeaveGuard } from './LeaveGuard';
import { SavingStatus } from './SavingStatus';
import { stepsFor } from './steps';

type EventFormStepsProps = {
    session: EventFormSession;
    host: OwnProfileSummary;
    /** The step in the URL. One this event doesn't have opens the first. */
    stepName: string | null;
};

/** The form's frame: the steps, the one that's open, and moving between them. */
export const EventFormSteps = ({ session, host, stepName }: EventFormStepsProps) => {
    const navigate = useNavigate();
    const snapshot = useSyncExternalStore(session.subscribe, session.getSnapshot);
    const { form, draftId, problems } = snapshot;
    const [isMoving, setIsMoving] = useState(false);
    const heading = useRef<HTMLHeadingElement>(null);
    const openStep = useRef<string | null>(null);

    const steps = stepsFor(form);
    const step = steps.find(({ name }) => name === stepName) ?? steps[0];
    const index = steps.indexOf(step);
    const refusals = step.fields.flatMap((field) => {
        const problem = problems[field];
        return problem?.isRefused ? [{ field, reason: problem.reason }] : [];
    });

    // However the step changed: Next, a step's link or the back button.
    useEffect(() => {
        const hasChangedStep = openStep.current !== null && openStep.current !== step.name;
        openStep.current = step.name;
        if (!hasChangedStep) return;
        void session.save();
        heading.current?.focus();
    }, [session, step.name]);

    useEffect(
        () => () => {
            openStep.current = null;
            session.dispose();
        },
        [session],
    );

    const goToNextStep = async (event: FormEvent) => {
        event.preventDefault();
        if (isMoving) return;
        setIsMoving(true);
        await session.save({ start: true });
        setIsMoving(false);
        // They left, or opened another step, while it was saving.
        if (openStep.current !== step.name) return;
        const saved = session.getSnapshot();
        const refused = step.fields.find((field) => saved.problems[field]?.isRefused);
        if (refused) document.getElementById(fieldId(refused))?.focus();
        else if (saved.draftId) void navigate(eventFormUrl({ draftId: saved.draftId, step: steps[index + 1].name }));
    };

    const openForm = useMemo(
        () => ({ ...snapshot, edit: session.edit, withDraft: session.withDraft, adopt: session.adopt, host }),
        [snapshot, session, host],
    );

    return (
        <EventFormContext.Provider value={openForm}>
            <LeaveGuard session={session} />
            <nav aria-label="Steps">
                <ol className={styles.steps}>
                    {steps.map(({ name, title }, position) => (
                        <li key={name}>
                            <Link
                                to={eventFormUrl({ draftId, step: name })}
                                className={`${styles.step} ${name === step.name ? styles.stepOpen : ''}`}
                                aria-current={name === step.name ? 'step' : undefined}
                            >
                                <span className={styles.stepNumber}>{position + 1}</span> {title}
                            </Link>
                        </li>
                    ))}
                </ol>
            </nav>
            <SavingStatus onTryAgain={() => void session.save()} />
            <form onSubmit={(event) => void goToNextStep(event)} noValidate>
                <section className={`${hostStyles.card} ${hostStyles.form}`} aria-labelledby="event-form-step">
                    <h2
                        id="event-form-step"
                        ref={heading}
                        tabIndex={-1}
                        className={`${hostStyles.sectionTitle} ${styles.stepTitle}`}
                    >
                        {step.title}
                    </h2>
                    <step.Content />
                </section>
                {refusals.length > 0 && (
                    <div className={hostStyles.fieldError} role="alert">
                        Fix this before the next step:
                        <ul className={styles.refusals}>
                            {refusals.map(({ field, reason }) => (
                                <li key={field}>{reason}</li>
                            ))}
                        </ul>
                    </div>
                )}
                <div className={hostStyles.formActions}>
                    {index > 0 && (
                        <Link
                            to={eventFormUrl({ draftId, step: steps[index - 1].name })}
                            className={hostStyles.ghostBtn}
                        >
                            Back
                        </Link>
                    )}
                    {index < steps.length - 1 && (
                        <button type="submit" className={hostStyles.primaryBtn} disabled={isMoving}>
                            {isMoving ? 'Saving…' : 'Next'}
                        </button>
                    )}
                </div>
            </form>
        </EventFormContext.Provider>
    );
};
