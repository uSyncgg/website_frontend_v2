import { useCallback, useMemo, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import type { OwnImages } from 'services/eventDrafts';
import type { ListingToEdit } from 'services/events';
import { LISTED_TYPE_LABELS } from 'utils/listedEvents';
import { Modal } from '../hostShared';
import hostStyles from '../Host.module.css';
import { LinkField, NameField } from '../EventForm/basicsFields';
import { DescriptionField } from '../EventForm/DetailsStep';
import { ListedEntryFee } from '../EventForm/EntryFeeStep';
import { EventFieldsContext } from '../EventForm/EventFieldsContext';
import type { EventFields } from '../EventForm/EventFieldsContext';
import styles from '../EventForm/EventForm.module.css';
import { focusField } from '../EventForm/fields';
import { LeaveGuard } from '../EventForm/LeaveGuard';
import { keysIn } from '../EventForm/savedFields';
import type { FieldProblems } from '../EventForm/savedFields';
import { PublishedEventImages, usePublishedImages } from '../PublishedEventImages';
import { ListingContext } from './ListingContext';
import type { ListingEditor } from './listingEditors';
import { listingEdit, listingFormFrom } from './listingForm';
import type { ListingForm } from './listingForm';
import { DetailBullets, FeeBullets } from './StaffBullets';
import { useListingSave } from './useListingSave';

type EditListedEventFormProps = {
    listing: ListingToEdit;
    editor: ListingEditor;
    onEdited: () => void;
    onSaved: () => void;
};

/** Everything about a listed event its owner can change, saved together. */
export const EditListedEventForm = ({ listing, editor, onEdited, onSaved }: EditListedEventFormProps) => {
    const [form, setForm] = useState(() => listingFormFrom(listing));
    const [warnings, setWarnings] = useState<string[]>([]);
    const changed = useMemo(() => listingEdit(listing, form), [listing, form]);
    const [images, setImages] = useState<OwnImages>({ bannerImg: listing.bannerImg, headerImg: listing.headerImg });
    const {
        changes: imageChanges,
        changeImage,
        isChangingAny,
    } = usePublishedImages(listing.id, (image) => setImages((before) => ({ ...before, ...image })));
    const { saving, problems, canSend, send } = useListingSave(listing, changed, onSaved);

    const hasEdits = keysIn(changed.changes).length > 0 || keysIn(changed.problems).length > 0;
    const hasUnsavedEdits = useCallback(() => hasEdits || isChangingAny, [hasEdits, isChangingAny]);
    const isSaving = saving.state === 'sending' || saving.state === 'sent';

    const edit = (changes: Partial<ListingForm>) => {
        setForm((before) => ({ ...before, ...changes }));
        onEdited();
    };
    const save = (event: FormEvent) => {
        event.preventDefault();
        if (!hasEdits || isSaving || isChangingAny || !canSend()) return;
        const toConfirm = editor.warnings(listing, form, changed.changes);
        if (toConfirm.length > 0) setWarnings(toConfirm);
        else void send();
    };

    return (
        <ListingContext.Provider value={{ listing, form, edit }}>
            <EventFieldsContext.Provider value={{ form, edit, problems, locked: lockedFields(listing, editor) }}>
                <LeaveGuard hasUnsavedEdits={hasUnsavedEdits} />
                <form onSubmit={save} noValidate>
                    {/* What's typed during a save would be lost once the event loads again. */}
                    <fieldset disabled={isSaving} className={styles.sections} aria-label={listing.name ?? 'Your event'}>
                        <Section title="Basics">
                            <p className={hostStyles.muted}>
                                {LISTED_TYPE_LABELS[listing.eventType]}. Its type and page address can't be changed.
                            </p>
                            <NameField />
                            <LinkField />
                            <editor.Basics />
                        </Section>
                        <Section title="Details">
                            <DetailBullets />
                            <DescriptionField />
                            {editor.Details && <editor.Details />}
                            <PublishedEventImages
                                images={images}
                                changes={imageChanges}
                                onChange={changeImage}
                                isVerified={listing.verified}
                                verifiedSubject={listing.hasHost ? 'your account' : 'this event'}
                            />
                        </Section>
                        <Section title="Entry fee & prize">
                            <FeeBullets />
                            <ListedEntryFee />
                        </Section>
                        {saving.state === 'refused' && <NotSaved message={saving.message} problems={problems} />}
                        <div className={hostStyles.formActions}>
                            <p className={styles.saveStatus} role="status">
                                {saveHint(hasEdits, isChangingAny)}
                            </p>
                            <button
                                type="submit"
                                className={hostStyles.primaryBtn}
                                disabled={!hasEdits || isChangingAny}
                            >
                                {isSaving ? 'Saving…' : 'Save'}
                            </button>
                        </div>
                    </fieldset>
                </form>
                {warnings.length > 0 && (
                    <ConfirmSave
                        warnings={warnings}
                        onClose={() => setWarnings([])}
                        onConfirm={() => {
                            setWarnings([]);
                            void send();
                        }}
                    />
                )}
            </EventFieldsContext.Provider>
        </ListingContext.Provider>
    );
};

const saveHint = (hasEdits: boolean, isChangingImages: boolean): string => {
    if (!hasEdits) return 'No changes yet.';
    return isChangingImages
        ? 'You can save once your image is done.'
        : 'Except for images, nothing changes on your listing until you save.';
};

const lockedFields = (listing: ListingToEdit, editor: ListingEditor): EventFields['locked'] => ({
    startsAt: listing.cantMoveStartReason ?? undefined,
    ...editor.lockedFields?.(listing),
});

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
    <section className={`${hostStyles.card} ${hostStyles.form}`} aria-label={title}>
        <h2 className={`${hostStyles.sectionTitle} ${styles.stepTitle}`}>{title}</h2>
        {children}
    </section>
);

/** Every problem also shows beside its field, which can be far up the page. */
const NotSaved = ({ message, problems }: { message: string; problems: FieldProblems }) => {
    const listed = keysIn(problems).flatMap((field) => {
        const problem = problems[field];
        return problem ? [{ field, reason: problem.reason }] : [];
    });
    if (!message && listed.length === 0) return null;
    return (
        <div className={hostStyles.fieldError} role="alert">
            {message || "Your changes weren't saved. Fix these first:"}
            {listed.length > 0 && (
                <ul className={styles.refusals}>
                    {listed.map(({ field, reason }) => (
                        <li key={field}>
                            <button type="button" className={hostStyles.linkBtn} onClick={() => focusField(field)}>
                                {reason}
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

type ConfirmSaveProps = { warnings: string[]; onClose: () => void; onConfirm: () => void };

const ConfirmSave = ({ warnings, onClose, onConfirm }: ConfirmSaveProps) => (
    <Modal title="Save these changes?" onClose={onClose}>
        {warnings.map((warning) => (
            <p key={warning} className={hostStyles.blurb}>
                {warning}
            </p>
        ))}
        <div className={hostStyles.btnRow}>
            <button type="button" className={hostStyles.primaryBtn} autoFocus onClick={onClose}>
                Keep editing
            </button>
            <button type="button" className={hostStyles.dangerBtn} onClick={onConfirm}>
                Save changes
            </button>
        </div>
    </Modal>
);
