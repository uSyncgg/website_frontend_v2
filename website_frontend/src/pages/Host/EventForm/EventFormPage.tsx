import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router';
import { LoadingWheel } from 'components/LoadingWheel/LoadingWheel';
import { useCurrentUser } from 'hooks';
import { useAsync } from 'hooks/useEvents';
import { getEventAddress } from 'services/addresses';
import { getHostedEvent } from 'services/brackets';
import type { HostedEvent } from 'services/brackets';
import { getEventDraft, listEventDrafts } from 'services/eventDrafts';
import type { DraftEvent } from 'services/eventDrafts';
import { getApiErrorMessage, getLoadErrorMessage, isNotFound } from 'utils/apiError';
import { apiErrorStatus } from 'utils/apiErrorStatus';
import { canStartAnother } from 'utils/draftEvents';
import { eventFormUrl, readEventFormParams } from 'utils/eventFormUrl';
import { HOSTING_DASHBOARD_PATH } from 'utils/hostEvents';
import { addProfileUrl, canPostEvents, postingProfile } from 'utils/profiles';
import type { OwnProfileSummary } from 'utils/profiles';
import hostStyles from '../Host.module.css';
import { EventFormSteps } from './EventFormSteps';
import { eventFormFromHosted } from './duplicatedEvent';
import { blankEventForm, eventFormFromSaved } from './eventForm';
import { DuplicateNotice } from './DuplicateNotice';
import { EventFormSession } from './eventFormSession';
import { ResumeOffer } from './ResumeOffer';

/** The event form, for any account with a host profile, whether or not its bracket hosting is on. */
export const EventFormPage = () => {
    const { status, profiles, refresh } = useCurrentUser();
    const location = useLocation();
    const host = postingProfile(profiles);

    if (status === 'loading') return <LoadingWheel />;
    if (status === 'anonymous') return <Navigate to="/login" state={{ from: location }} replace />;
    if (status === 'incomplete') return <Navigate to="/complete-profile" replace />;
    if (status === 'error') {
        return (
            <Notice title="We couldn't load your account">
                <button type="button" className={hostStyles.secondaryBtn} onClick={() => void refresh()}>
                    Try again
                </button>
            </Notice>
        );
    }
    if (!host) {
        return (
            <Notice title="You need a host profile to post events">
                <Link to={addProfileUrl('host')} className={hostStyles.secondaryBtn}>
                    Add a host profile
                </Link>
            </Notice>
        );
    }
    return <FormInUrl host={host} />;
};

const FormInUrl = ({ host }: { host: OwnProfileSummary }) => {
    const [params] = useSearchParams();
    const { draftId, from } = readEventFormParams(params);
    const { opened, onStarted } = useOpenedForm({ draftId, from });
    return (
        <Page>
            <ViewedAsHost key={opened.key}>
                {opened.draftId ? (
                    <SavedEvent draftId={opened.draftId} host={host} onStarted={onStarted} />
                ) : (
                    <NewEvent from={opened.from} host={host} onStarted={onStarted} />
                )}
            </ViewedAsHost>
        </Page>
    );
};

/**
 * Switches to the host profile before a form opens, as the dashboard it leads to only shows a host's events
 * while viewing as one. Not again while it's open: that would drop what's typed.
 */
const ViewedAsHost = ({ children }: { children: ReactNode }) => {
    const { defaultProfile, switchProfile } = useCurrentUser();
    const isHost = canPostEvents(defaultProfile);
    const [isReady, setIsReady] = useState(isHost);
    const [error, setError] = useState<unknown>(null);
    const isSwitching = useRef(false);
    if (isHost && !isReady) setIsReady(true);

    useEffect(() => {
        // A login token refresh gives a new switchProfile, which isn't a reason to ask twice.
        if (isReady || error || isSwitching.current) return;
        isSwitching.current = true;
        switchProfile('host')
            .catch(setError)
            .finally(() => {
                isSwitching.current = false;
            });
    }, [isReady, error, switchProfile]);

    if (isReady) return children;
    if (!error) return <p className={hostStyles.muted}>Switching to your host profile…</p>;
    return (
        <EmptyState title="We couldn't switch to your host profile">
            <p className={hostStyles.muted}>{getApiErrorMessage(error)}</p>
            <button type="button" className={hostStyles.secondaryBtn} onClick={() => setError(null)}>
                Try again
            </button>
        </EmptyState>
    );
};

type OpenedForm = {
    key: number;
    /** What the form was opened with: null for a new event, even once it's saved. */
    draftId: string | null;
    /** The hosted event a new one is a copy of. */
    from: string | null;
    inUrl: EventInUrl;
    started: string | null;
};

type EventInUrl = { draftId: string | null; from: string | null };

/**
 * Which form is open. Another Draft Event in the URL opens another form, but not when it's the one
 * the open form has just started: that would drop what's typed.
 */
const useOpenedForm = (inUrl: EventInUrl) => {
    const [opened, setOpened] = useState<OpenedForm>({ key: 0, ...inUrl, inUrl, started: null });
    if (inUrl.draftId !== opened.inUrl.draftId || inUrl.from !== opened.inUrl.from) {
        setOpened(
            inUrl.draftId && inUrl.draftId === opened.started
                ? { ...opened, inUrl }
                : { key: opened.key + 1, ...inUrl, inUrl, started: null },
        );
    }
    const onStarted = (started: string) => setOpened((current) => ({ ...current, started }));
    return { opened, onStarted };
};

type OpenFormProps = { host: OwnProfileSummary; onStarted: (draftId: string) => void };

const NewEvent = ({ from, ...props }: OpenFormProps & { from: string | null }) => {
    const [params] = useSearchParams();
    const { data: drafts, error } = useAsync(listEventDrafts, []);
    const isStarted = readEventFormParams(params).draftId !== null;

    if (!drafts && !error) return <p className={hostStyles.muted}>Loading your Draft Events…</p>;
    // The dashboard says to publish or delete one.
    if (drafts && !canStartAnother(drafts)) return <Navigate to={HOSTING_DASHBOARD_PATH} replace />;
    return (
        <>
            {!isStarted && drafts && drafts.length > 0 && <ResumeOffer drafts={drafts} />}
            {!isStarted && !drafts && (
                <p className={hostStyles.muted} role="alert">
                    {getLoadErrorMessage(error, "We couldn't load your Draft Events.")} You can still start a new event.
                </p>
            )}
            {from ? <DuplicatedEvent from={from} {...props} /> : <BlankEvent {...props} />}
        </>
    );
};

const BlankEvent = ({ host, onStarted }: OpenFormProps) => {
    const [params] = useSearchParams();
    const { eventType, game } = readEventFormParams(params);
    const [session] = useState(
        () => new EventFormSession(blankEventForm({ hostProfile: host.public_id, eventType, game })),
    );
    return <OpenForm session={session} host={host} onStarted={onStarted} />;
};

type EventToCopy = { event: HostedEvent; address: string | null };

/** Null for one this account can't duplicate: someone else's, or a listed one that only has its bracket here. */
const loadEventToCopy = async (eventId: string): Promise<EventToCopy | null> => {
    const event = await getHostedEvent(eventId);
    if (!event.isEventOwner || event.listedLan) return null;
    return { event, address: event.eventType === 'lan' ? await getEventAddress(eventId) : null };
};

const DuplicatedEvent = ({ from, ...props }: OpenFormProps & { from: string }) => {
    const [attempt, setAttempt] = useState(0);
    const { data: original, loading, error } = useAsync(() => loadEventToCopy(from), [from, attempt]);

    if (original) return <CopiedEvent original={original} from={from} {...props} />;
    if (loading) return <p className={hostStyles.muted}>Loading the event to duplicate…</p>;
    if (!error || isNotFound(error)) {
        return (
            <EmptyState title="This event can't be duplicated">
                <p className={hostStyles.muted}>It may have been deleted, or it isn't one you hosted on uSync.</p>
                <Link to={eventFormUrl()} className={hostStyles.secondaryBtn}>
                    Start a new event
                </Link>
            </EmptyState>
        );
    }
    return (
        <LoadFailed
            title="We couldn't load the event to duplicate"
            error={error}
            onTryAgain={() => setAttempt(attempt + 1)}
        />
    );
};

const CopiedEvent = ({ original, from, host, onStarted }: OpenFormProps & { original: EventToCopy; from: string }) => {
    const { event, address } = original;
    const [session] = useState(
        () => new EventFormSession(eventFormFromHosted(event, { hostProfile: host.public_id, address })),
    );
    return (
        <>
            <DuplicateNotice event={event} address={address} />
            <OpenForm session={session} host={host} from={from} onStarted={onStarted} />
        </>
    );
};

const SavedEvent = ({ draftId, ...props }: OpenFormProps & { draftId: string }) => {
    const [attempt, setAttempt] = useState(0);
    const { data: draft, error } = useAsync(() => getEventDraft(draftId), [draftId, attempt]);

    if (draft) return <ResumedEvent draft={draft} {...props} />;
    if (!error) return <p className={hostStyles.muted}>Loading your event…</p>;
    // The API refuses an id that isn't one with a 422, and it's just as gone to the host.
    if (isNotFound(error) || apiErrorStatus(error) === 422) {
        return (
            <EmptyState title="This Draft Event isn't here">
                <p className={hostStyles.muted}>
                    It may have been published or deleted, or it belongs to another account. Draft Events are deleted
                    after 30 days without edits.
                </p>
                <Link to={eventFormUrl()} className={hostStyles.secondaryBtn}>
                    Start a new event
                </Link>
            </EmptyState>
        );
    }
    return <LoadFailed title="We couldn't load your event" error={error} onTryAgain={() => setAttempt(attempt + 1)} />;
};

const ResumedEvent = ({ draft, host, onStarted }: OpenFormProps & { draft: DraftEvent }) => {
    const [session] = useState(
        () =>
            new EventFormSession(
                // One saved before the account's host profile was replaced names the old one.
                { ...eventFormFromSaved(draft.form), hostProfile: host.public_id },
                draft,
            ),
    );
    return <OpenForm session={session} host={host} onStarted={onStarted} />;
};

type OpenedSession = { session: EventFormSession; from?: string | null };

const OpenForm = ({ session, host, from = null, onStarted }: OpenFormProps & OpenedSession) => {
    const navigate = useNavigate();
    const [params] = useSearchParams();
    const { step } = readEventFormParams(params);

    useEffect(
        () =>
            session.onDraftStarted((draftId) => {
                onStarted(draftId);
                // Replaced, so going back from the next step finds the Draft Event and not a new form.
                void navigate({ search: withDraft(draftId, step) }, { replace: true });
            }),
        [session, onStarted, navigate, step],
    );

    return <EventFormSteps session={session} host={host} from={from} stepName={step} />;
};

const withDraft = (draftId: string, step: string | null): string =>
    new URLSearchParams({ draft: draftId, ...(step ? { step } : {}) }).toString();

const Page = ({ children }: { children: ReactNode }) => (
    <div className={`standardContainer ${hostStyles.page}`}>
        <title>uSync | Post an Event</title>
        <meta name="robots" content="noindex, nofollow" />
        <div className={hostStyles.narrow}>
            <div className={hostStyles.pageHeader}>
                <h1 className={hostStyles.title}>Post an event</h1>
            </div>
            {children}
        </div>
    </div>
);

const EmptyState = ({ title, children }: { title: string; children: ReactNode }) => (
    <div className={hostStyles.emptyState} role="alert">
        <h2 className={hostStyles.sectionTitle}>{title}</h2>
        {children}
    </div>
);

type LoadFailedProps = { title: string; error: unknown; onTryAgain: () => void };

const LoadFailed = ({ title, error, onTryAgain }: LoadFailedProps) => (
    <EmptyState title={title}>
        <p className={hostStyles.muted}>{getLoadErrorMessage(error, 'Check your connection and try again.')}</p>
        <button type="button" className={hostStyles.secondaryBtn} onClick={onTryAgain}>
            Try again
        </button>
    </EmptyState>
);

const Notice = (props: { title: string; children: ReactNode }) => (
    <Page>
        <EmptyState {...props} />
    </Page>
);
