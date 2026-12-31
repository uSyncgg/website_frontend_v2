import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { createEventUrl, eventDashboardUrl, lanUrl, manageEventUrl, ROUTE_PATHS } from 'routes/routePaths';
import type { PublishedDraft } from 'services/eventDrafts';
import { refreshWallet } from 'services/wallet';
import { readEventFormParams } from 'utils/eventFormUrl';
import type { StepName } from 'utils/eventFormUrl';
import type { OwnProfileSummary } from 'utils/profiles';
import hostStyles from '../Host.module.css';
import { publishedTournamentState } from '../PublishedEventNotice';
import styles from './EventForm.module.css';
import { EventFieldsContext } from './EventFieldsContext';
import type { EventFields } from './EventFieldsContext';
import { EventFormContext } from './EventFormContext';
import type { EventFormSession } from './eventFormSession';
import { isInPerson } from './eventForm';
import { guaranteeToPay } from './eventFormMoney';
import { focusField } from './fields';
import { LeaveGuard } from './LeaveGuard';
import { publishProblems } from './publishProblems';
import { SavingStatus } from './SavingStatus';
import { stepsFor } from './steps';
import { useEventAdmins } from './useEventAdmins';

// The same list every time, so nobody is looked up again.
const NOBODY: string[] = [];

/** Nobody has seen the event yet, so everything about it can still change. */
const NOTHING: EventFields['locked'] = {};

/** A hosted event's pages are found by its bracket. */
const managePageUrl = ({ id, bracketPublicId }: PublishedDraft): string => {
    if (!bracketPublicId) throw new Error(`The hosted event ${id} was published without a bracket.`);
    return manageEventUrl(bracketPublicId);
};

type EventFormStepsProps = {
    session: EventFormSession;
    host: OwnProfileSummary;
    /** The hosted event it's a copy of, if it is one. */
    from: string | null;
    /** The step in the URL. One this event doesn't have opens the first. */
    stepName: StepName | null;
};

/** The form's frame: the steps, the one that's open, and moving between them. */
export const EventFormSteps = ({ session, host, from, stepName }: EventFormStepsProps) => {
    const navigate = useNavigate();
    const linkedField = useLocation().hash.slice(1);
    const snapshot = useSyncExternalStore(session.subscribe, session.getSnapshot);
    const { form, draftId, problems, check } = snapshot;
    const [isMoving, setIsMoving] = useState(false);
    const heading = useRef<HTMLHeadingElement>(null);
    const openStep = useRef<string | null>(null);

    const steps = useMemo(() => stepsFor(form), [form]);
    const admins = useEventAdmins(form.hosting === 'hosted' ? form.admins : NOBODY);
    const whatIsWrong = publishProblems(steps, { problems, check }, admins.players);
    const step = steps.find(({ name }) => name === stepName) ?? steps[0];
    const index = steps.indexOf(step);
    const refusals = step.fields.flatMap((field) => {
        const problem = problems[field];
        return problem?.isRefused ? [{ field, reason: problem.reason }] : [];
    });

    // However the step changed: Next, a step's or field's link, or the back button.
    useEffect(() => {
        const previousStep = openStep.current;
        if (previousStep === step.name) return;
        openStep.current = step.name;
        void session.check();
        if (previousStep !== null && !(linkedField && focusField(linkedField))) heading.current?.focus();
    }, [session, step.name, linkedField]);

    useEffect(
        () => () => {
            openStep.current = null;
            session.dispose();
        },
        [session],
    );

    const hasUnsavedEdits = useCallback(() => session.getSnapshot().hasUnsavedEdits, [session]);
    const stepUrl = (to: StepName, field?: string) => createEventUrl({ draftId, from, step: to, field });

    const goToNextStep = async (event: FormEvent) => {
        event.preventDefault();
        if (isMoving || index === steps.length - 1) return;
        setIsMoving(true);
        await session.save({ start: true });
        setIsMoving(false);
        // They left, or opened another step, while it was saving.
        if (openStep.current !== step.name) return;
        const saved = session.getSnapshot();
        const refused = step.fields.find((field) => saved.problems[field]?.isRefused);
        if (refused) focusField(refused);
        else if (saved.draftId) void navigate(createEventUrl({ draftId: saved.draftId, step: steps[index + 1].name }));
    };

    const openForm = {
        ...snapshot,
        edit: session.edit,
        withDraft: session.withDraft,
        adopt: session.adopt,
        changeImage: session.changeImage,
        checkAgain: () => void session.check(),
        publish: async () => {
            const published = await session.publish();
            // They may have left for another page while it was on its way.
            if (!published || openStep.current === null) return;
            // Replaced, as the Draft Event at this address is gone.
            if (published.hosting === 'hosted') {
                // The account menu shows it too.
                if (guaranteeToPay(form) !== null) void refreshWallet();
                void navigate(managePageUrl(published), { replace: true });
                return;
            }
            if (published.hosting === 'listed' && isInPerson(form)) {
                void navigate(lanUrl(published.path), { replace: true });
                return;
            }
            void navigate(eventDashboardUrl('hosting'), { replace: true, state: publishedTournamentState(form.name) });
        },
        host,
        steps,
        stepUrl,
        admins,
        publishProblems: whatIsWrong,
    };

    return (
        <EventFormContext.Provider value={openForm}>
            <EventFieldsContext.Provider value={{ form, edit: session.edit, problems, locked: NOTHING }}>
                <LeaveGuard
                    hasUnsavedEdits={hasUnsavedEdits}
                    staysOnForm={({ pathname, search }) => {
                        const next = readEventFormParams(new URLSearchParams(search));
                        // Read now, as a Draft Event can be started between two renders.
                        const openDraftId = session.getSnapshot().draftId;
                        return (
                            pathname === ROUTE_PATHS.createEvent &&
                            next.draftId === openDraftId &&
                            (openDraftId !== null || next.from === from)
                        );
                    }}
                />
                <nav aria-label="Steps">
                    <ol className={styles.steps}>
                        {steps.map(({ name, title }, position) => {
                            const isUnfinished = whatIsWrong.some((problem) => problem.step?.name === name);
                            return (
                                <li key={name}>
                                    <Link
                                        to={stepUrl(name)}
                                        className={`${styles.step} ${name === step.name ? styles.stepOpen : ''} ${isUnfinished ? styles.stepUnfinished : ''}`}
                                        aria-current={name === step.name ? 'step' : undefined}
                                    >
                                        <span className={styles.stepNumber}>{position + 1}</span> {title}
                                        {isUnfinished && <span className={styles.srOnly}> (unfinished)</span>}
                                    </Link>
                                </li>
                            );
                        })}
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
                            <Link to={stepUrl(steps[index - 1].name)} className={hostStyles.ghostBtn}>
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
            </EventFieldsContext.Provider>
        </EventFormContext.Provider>
    );
};
