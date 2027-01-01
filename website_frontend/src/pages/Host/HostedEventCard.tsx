import type { FormEvent, ReactNode } from 'react';
import type { HostedEvent } from 'services/brackets';
import { blankEventForm } from './EventForm/eventForm';
import type { EventForm } from './EventForm/eventForm';
import { EventFieldsContext } from './EventForm/EventFieldsContext';
import formStyles from './EventForm/EventForm.module.css';
import styles from './Host.module.css';
import { useUnsavedCard } from './UnsavedCards';
import type { CardSave } from './useCardSave';

type HostedEventCardProps = {
    event: HostedEvent;
    title: string;
    saveLabel: string;
    /** The values of the card's fields. */
    fields: Partial<EventForm>;
    onEdit: (changes: Partial<EventForm>) => void;
    hasChanges: boolean;
    /** If that's more than what a save would send, such as an address that isn't picked yet. */
    hasUnsavedEdits?: boolean;
    cardSave: CardSave;
    onSave: () => Promise<void>;
    savedText?: string;
    children: ReactNode;
};

/** Some of a hosted event's details on its manage page, with the event form's fields and their own Save. */
export const HostedEventCard = ({
    event,
    title,
    saveLabel,
    fields,
    onEdit,
    hasChanges,
    hasUnsavedEdits = hasChanges,
    cardSave: { saving, problems, save, edited },
    onSave,
    savedText = 'Saved.',
    children,
}: HostedEventCardProps) => {
    useUnsavedCard(hasUnsavedEdits);
    const isSaving = saving.state === 'sending';
    const form: EventForm = {
        ...blankEventForm({ hostProfile: event.hostProfile ?? '', eventType: event.eventType === 'lan' ? 'lan' : '' }),
        ...fields,
    };
    const edit = (changes: Partial<EventForm>) => {
        onEdit(changes);
        edited();
    };
    const submit = (submitted: FormEvent) => {
        submitted.preventDefault();
        if (hasChanges) void save(onSave);
    };
    return (
        <EventFieldsContext.Provider value={{ form, edit, problems, locked: {} }}>
            <section className={styles.card} aria-label={title}>
                <h2 className={styles.sectionTitle}>{title}</h2>
                <form onSubmit={submit} noValidate>
                    <fieldset disabled={isSaving} className={formStyles.sections}>
                        {children}
                        {saving.state === 'refused' && saving.message && (
                            <p className={styles.fieldError} role="alert">
                                {saving.message}
                            </p>
                        )}
                        <div className={styles.formActions}>
                            <p className={formStyles.saveStatus} role="status">
                                {statusText(hasChanges, saving.state, savedText)}
                            </p>
                            <button type="submit" className={styles.secondaryBtn} disabled={!hasChanges}>
                                {isSaving ? 'Saving…' : saveLabel}
                            </button>
                        </div>
                    </fieldset>
                </form>
            </section>
        </EventFieldsContext.Provider>
    );
};

const statusText = (hasChanges: boolean, state: CardSave['saving']['state'], savedText: string): string => {
    if (hasChanges) return 'Nothing changes on your event until you save.';
    return state === 'sent' ? savedText : '';
};
