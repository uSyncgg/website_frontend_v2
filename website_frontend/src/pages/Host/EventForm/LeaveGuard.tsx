import { useEffect } from 'react';
import { useBlocker } from 'react-router';
import type { Location } from 'react-router';
import { Modal } from '../hostShared';
import hostStyles from '../Host.module.css';

type LeaveGuardProps = {
    /** Asked when they leave, as a save can finish between two renders. */
    hasUnsavedEdits: () => boolean;
    /** Whether another address is still this form. */
    staysOnForm?: (next: Location) => boolean;
};

/** Asks before unsaved edits are lost, whether the host closes the tab or goes to another page. */
export const LeaveGuard = ({ hasUnsavedEdits, staysOnForm = () => false }: LeaveGuardProps) => {
    const blocker = useBlocker(({ nextLocation }) => hasUnsavedEdits() && !staysOnForm(nextLocation));

    useEffect(() => {
        const askFirst = (event: BeforeUnloadEvent) => {
            if (hasUnsavedEdits()) event.preventDefault();
        };
        window.addEventListener('beforeunload', askFirst);
        return () => window.removeEventListener('beforeunload', askFirst);
    }, [hasUnsavedEdits]);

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
