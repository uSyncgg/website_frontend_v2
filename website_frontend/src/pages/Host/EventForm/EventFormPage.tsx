import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router';
import { LoadingWheel } from 'components/LoadingWheel/LoadingWheel';
import { useCurrentUser } from 'hooks';
import { useAsync } from 'hooks/useEvents';
import { getEventDraft, listEventDrafts } from 'services/eventDrafts';
import type { DraftEvent } from 'services/eventDrafts';
import { getLoadErrorMessage, isNotFound } from 'utils/apiError';
import { apiErrorStatus } from 'utils/apiErrorStatus';
import { canStartAnother } from 'utils/draftEvents';
import { eventFormUrl, readEventFormParams } from 'utils/eventFormUrl';
import { HOSTING_DASHBOARD_PATH } from 'utils/hostEvents';
import { addProfileUrl } from 'utils/profiles';
import type { OwnProfileSummary } from 'utils/profiles';
import hostStyles from '../Host.module.css';
import { EventFormSteps } from './EventFormSteps';
import { blankEventForm, eventFormFromSaved } from './eventForm';
import { EventFormSession } from './eventFormSession';
import { ResumeOffer } from './ResumeOffer';

/** The event form, for any account with a host profile, whether or not its bracket hosting is on. */
export const EventFormPage = () => {
    const { status, profiles, refresh } = useCurrentUser();
    const location = useLocation();
    const host = profiles.find((profile) => profile.type === 'host');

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
    const { draftId } = readEventFormParams(params);
    const { opened, onStarted } = useOpenedForm(draftId);
    return (
        <Page>
            {opened.draftId ? (
                <SavedEvent key={opened.key} draftId={opened.draftId} host={host} onStarted={onStarted} />
            ) : (
                <NewEvent key={opened.key} host={host} onStarted={onStarted} />
            )}
        </Page>
    );
};

type OpenedForm = {
    key: number;
    /** What the form was opened with: null for a new event, even once it's saved. */
    draftId: string | null;
    inUrl: string | null;
    started: string | null;
};

/**
 * Which form is open. Another Draft Event in the URL opens another form, but not when it's the one
 * the open form has just started: that would drop what's typed.
 */
const useOpenedForm = (inUrl: string | null) => {
    const [opened, setOpened] = useState<OpenedForm>({ key: 0, draftId: inUrl, inUrl, started: null });
    if (inUrl !== opened.inUrl) {
        setOpened(
            inUrl && inUrl === opened.started
                ? { ...opened, inUrl }
                : { key: opened.key + 1, draftId: inUrl, inUrl, started: null },
        );
    }
    const onStarted = (started: string) => setOpened((current) => ({ ...current, started }));
    return { opened, onStarted };
};

type OpenFormProps = { host: OwnProfileSummary; onStarted: (draftId: string) => void };

const NewEvent = (props: OpenFormProps) => {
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
            <BlankEvent {...props} />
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
    return (
        <EmptyState title="We couldn't load your event">
            <p className={hostStyles.muted}>{getLoadErrorMessage(error, 'Check your connection and try again.')}</p>
            <button type="button" className={hostStyles.secondaryBtn} onClick={() => setAttempt(attempt + 1)}>
                Try again
            </button>
        </EmptyState>
    );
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

const OpenForm = ({ session, host, onStarted }: OpenFormProps & { session: EventFormSession }) => {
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

    return <EventFormSteps session={session} host={host} stepName={step} />;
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

const Notice = (props: { title: string; children: ReactNode }) => (
    <Page>
        <EmptyState {...props} />
    </Page>
);
