import { useState } from 'react';
import { useNavigate } from 'react-router';
import { eventDashboardUrl } from 'routes/routePaths';
import { deleteEvent } from 'services/brackets';
import type { HostedEvent } from 'services/brackets';
import { isListedLan } from 'utils/hostEvents';
import styles from './Host.module.css';

type DeleteLanBracketProps = { event: HostedEvent; hasResult: boolean };

/** Deletes a listed LAN's bracket and leaves the LAN. Nothing for an account that can't, or a hosted event. */
export const DeleteLanBracket = ({ event, hasResult }: DeleteLanBracketProps) => {
    const navigate = useNavigate();
    const [isDeleting, setIsDeleting] = useState(false);
    if (!isListedLan(event) || !event.canDelete) return null;

    const remove = async () => {
        const lost = hasResult ? 'It has results, which will be lost. ' : '';
        const question =
            `Delete this bracket? ${lost}Its seeding, teams added by hand and event admins go too. ` +
            "The LAN, its passes and its pass orders stay. This can't be undone.";
        if (!window.confirm(question)) return;
        setIsDeleting(true);
        if (await deleteEvent(event.id)) void navigate(eventDashboardUrl('hosting'));
        else setIsDeleting(false);
    };

    return (
        <button type="button" className={styles.dangerBtn} disabled={isDeleting} onClick={() => void remove()}>
            Delete bracket
        </button>
    );
};
