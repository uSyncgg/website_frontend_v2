import { useEffect, useRef, useState } from 'react';
import type { OwnListedEvent } from 'hooks/useOwnListedEvents';
import { cancelListedEvent, deleteListedEvent } from 'services/events';
import { getApiErrorMessage } from 'utils/apiError';
import { Modal } from './hostShared';
import styles from './Host.module.css';

export type ListedEventAction = 'cancel' | 'delete';
export type AskListedEventAction = (event: OwnListedEvent, action: ListedEventAction) => void;

type ActionTexts = {
    title: string;
    consequence: string;
    confirm: string;
    confirming: string;
    done: string;
    run: (eventId: string) => Promise<unknown>;
};

const ACTIONS: Record<ListedEventAction, ActionTexts> = {
    cancel: {
        title: 'Cancel this event?',
        consequence: "will show as cancelled. You can't undo this.",
        confirm: 'Cancel event',
        confirming: 'Cancelling…',
        done: "was cancelled. It's under Archived now.",
        run: cancelListedEvent,
    },
    delete: {
        title: 'Delete this event?',
        consequence: "and its page will be deleted. You can't undo this.",
        confirm: 'Delete event',
        confirming: 'Deleting…',
        done: 'was deleted.',
        run: deleteListedEvent,
    },
};

// Never when: staff refund each pass by hand.
const refundText = (paidPasses: number) =>
    paidPasses === 1
        ? '1 pass sold. uSync staff will refund it.'
        : `${paidPasses} passes sold. uSync staff will refund them.`;

/** Cancelling and deleting the events of a list, which `reload` brings up to date. Show both elements beside it. */
export const useListedEventActions = (reload: () => Promise<void>) => {
    const [asking, setAsking] = useState<{ event: OwnListedEvent; action: ListedEventAction } | null>(null);
    const [done, setDone] = useState('');

    const ask: AskListedEventAction = (event, action) => {
        setDone('');
        setAsking({ event, action });
    };
    const finish = async (message: string) => {
        await reload();
        setAsking(null);
        setDone(message);
    };

    return {
        ask,
        doneNotice: done ? <DoneNotice message={done} /> : null,
        dialog: asking && (
            <ConfirmAction
                {...asking}
                onDone={finish}
                onClose={() => setAsking(null)}
                onCloseRefused={() => {
                    setAsking(null);
                    // What was refused shouldn't have been offered, so the list is out of date.
                    void reload();
                }}
            />
        ),
    };
};

const DoneNotice = ({ message }: { message: string }) => {
    const notice = useRef<HTMLParagraphElement>(null);
    // The button that had focus is gone.
    useEffect(() => notice.current?.focus(), []);
    return (
        <p ref={notice} role="status" tabIndex={-1} className={styles.publishedNotice}>
            {message}
        </p>
    );
};

type ConfirmActionProps = {
    event: OwnListedEvent;
    action: ListedEventAction;
    onDone: (message: string) => Promise<void>;
    onClose: () => void;
    onCloseRefused: () => void;
};

const ConfirmAction = ({ event, action, onDone, onClose, onCloseRefused }: ConfirmActionProps) => {
    const [isRunning, setIsRunning] = useState(false);
    const [error, setError] = useState('');
    const { title, consequence, confirm, confirming, done, run } = ACTIONS[action];
    const close = error ? onCloseRefused : onClose;

    const runIt = async () => {
        setIsRunning(true);
        setError('');
        try {
            await run(event.id);
        } catch (failure) {
            setError(getApiErrorMessage(failure));
            setIsRunning(false);
            return;
        }
        await onDone(`${event.name} ${done}`);
    };

    return (
        <Modal title={title} onClose={close}>
            <p className={styles.blurb}>
                <strong>{event.name}</strong> {consequence}
            </p>
            {action === 'cancel' && event.paidPasses > 0 && (
                <p className={styles.blurb}>{refundText(event.paidPasses)}</p>
            )}
            {error && (
                <p className={styles.fieldError} role="alert">
                    {error}
                </p>
            )}
            <div className={styles.btnRow}>
                <button type="button" className={styles.primaryBtn} autoFocus onClick={close}>
                    Keep it
                </button>
                <button type="button" className={styles.dangerBtn} disabled={isRunning} onClick={() => void runIt()}>
                    {isRunning ? confirming : confirm}
                </button>
            </div>
        </Modal>
    );
};
