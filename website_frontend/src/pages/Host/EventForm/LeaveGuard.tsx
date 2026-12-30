import { useEffect } from 'react';
import { useBlocker } from 'react-router';
import { ROUTE_PATHS } from 'routes/routePaths';
import { readEventFormParams } from 'utils/eventFormUrl';
import { Modal } from '../hostShared';
import hostStyles from '../Host.module.css';
import type { EventFormSession } from './eventFormSession';

/** Asks before unsaved edits are lost, whether the host closes the tab or goes to another page. */
export const LeaveGuard = ({ session, from }: { session: EventFormSession; from: string | null }) => {
    // Read when it's asked, as a save can finish or start a Draft Event between two renders.
    const blocker = useBlocker(({ nextLocation }) => {
        const { draftId, hasUnsavedEdits } = session.getSnapshot();
        const next = readEventFormParams(new URLSearchParams(nextLocation.search));
        const staysOnThisForm =
            nextLocation.pathname === ROUTE_PATHS.createEvent &&
            next.draftId === draftId &&
            (draftId !== null || next.from === from);
        return hasUnsavedEdits && !staysOnThisForm;
    });

    useEffect(() => {
        const askFirst = (event: BeforeUnloadEvent) => {
            if (session.getSnapshot().hasUnsavedEdits) event.preventDefault();
        };
        window.addEventListener('beforeunload', askFirst);
        return () => window.removeEventListener('beforeunload', askFirst);
    }, [session]);

    if (blocker.state !== 'blocked') return null;
    return (
        <Modal title="Leave without saving?" onClose={() => blocker.reset()}>
            <p className={hostStyles.blurb}>
                Some of your changes aren't saved yet. You'll lose them if you leave now.
            </p>
            <div className={hostStyles.btnRow}>
                <button type="button" className={hostStyles.primaryBtn} autoFocus onClick={() => blocker.reset()}>
                    Keep editing
                </button>
                <button type="button" className={hostStyles.dangerBtn} onClick={() => blocker.proceed()}>
                    Leave without saving
                </button>
            </div>
        </Modal>
    );
};
