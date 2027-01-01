import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { useNavigate } from 'react-router';
import { createEventUrl, lanUrl, manageEventUrl, ROUTE_PATHS, tournamentUrl } from 'routes/routePaths';
import type { PublishedDraft } from 'services/eventDrafts';
import { refreshWallet } from 'services/wallet';
import { readEventFormParams } from 'utils/eventFormUrl';
import type { StepName } from 'utils/eventFormUrl';
import type { OwnProfileSummary } from 'utils/profiles';
import { EventFieldsContext } from './EventFieldsContext';
import type { EventFields } from './EventFieldsContext';
import { EventFormContext } from './EventFormContext';
import type { EventFormSession } from './eventFormSession';
import { EventStepsContext } from './EventStepsContext';
import type { EventSteps } from './EventStepsContext';
import { isInPerson } from './eventForm';
import { guaranteeToPay } from './eventFormMoney';
import { focusField } from './fields';
import { PUBLISHING } from './finishWords';
import { LeaveGuard } from './LeaveGuard';
import { stepProblems } from './stepProblems';
import { SavingStatus } from './SavingStatus';
import { stepsFor } from './steps';
import { StepsFrame } from './StepsFrame';
import { useEventAdmins } from './useEventAdmins';
import { useOpenStep } from './useOpenStep';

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

/** The form's steps, saved as a Draft Event as the host moves between them, and publishing it. */
export const EventFormSteps = ({ session, host, from, stepName }: EventFormStepsProps) => {
    const navigate = useNavigate();
    const snapshot = useSyncExternalStore(session.subscribe, session.getSnapshot);
    const { form, draftId, problems, check, publishing } = snapshot;
    const [isMoving, setIsMoving] = useState(false);

    const steps = useMemo(() => stepsFor(form), [form]);
    const admins = useEventAdmins(form.hosting === 'hosted' ? form.admins : NOBODY);
    const whatIsWrong = stepProblems(steps, { problems, errors: check.errors }, admins.players);
    const checkAgain = useCallback(() => void session.check(), [session]);
    const open = useOpenStep(steps, stepName, checkAgain);
    const { step } = open;

    useEffect(() => () => session.dispose(), [session]);

    const hasUnsavedEdits = useCallback(() => session.getSnapshot().hasUnsavedEdits, [session]);

    const goToNextStep = async () => {
        setIsMoving(true);
        await session.save({ start: true });
        setIsMoving(false);
        if (!open.isStillOpen()) return;
        const saved = session.getSnapshot();
        const refused = step.fields.find((field) => saved.problems[field]?.isRefused);
        const next = steps[steps.indexOf(step) + 1];
        if (refused) focusField(refused);
        else if (saved.draftId) void navigate(createEventUrl({ draftId: saved.draftId, step: next.name }));
    };

    const openForm = {
        ...snapshot,
        edit: session.edit,
        withDraft: session.withDraft,
        adopt: session.adopt,
        changeImage: session.changeImage,
        checkAgain,
        publish: async () => {
            const published = await session.publish();
            // They may have left for another page while it was on its way.
            if (!published || open.hasLeftForm()) return;
            // Replaced, as the Draft Event at this address is gone.
            if (published.hosting === 'hosted') {
                // The account menu shows it too.
                if (guaranteeToPay(form) !== null) void refreshWallet();
                void navigate(managePageUrl(published), { replace: true });
                return;
            }
            const eventPage = isInPerson(form) ? lanUrl(published.path) : tournamentUrl(published.path);
            void navigate(eventPage, { replace: true });
        },
        host,
        stepProblems: whatIsWrong,
    };
    const eventSteps: EventSteps = {
        steps,
        stepUrl: (to, field) => createEventUrl({ draftId, from, step: to, field }),
        admins,
        finishWords: PUBLISHING,
        isFinishing: publishing.state === 'publishing',
        // If it can't be saved, leaving asks about it.
        saveBeforeLeaving: () => session.withDraft(() => Promise.resolve()).catch(() => undefined),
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
                <EventStepsContext.Provider value={eventSteps}>
                    <StepsFrame
                        open={open}
                        whatIsWrong={whatIsWrong}
                        status={<SavingStatus onTryAgain={() => void session.save()} />}
                        isMoving={isMoving}
                        onNext={() => void goToNextStep()}
                    />
                </EventStepsContext.Provider>
            </EventFieldsContext.Provider>
        </EventFormContext.Provider>
    );
};
