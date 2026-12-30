import {
    checkEventDraft,
    publishEventDraft,
    removeDraftImage,
    saveEventDraft,
    startEventDraft,
    uploadDraftImage,
} from 'services/eventDrafts';
import type {
    DraftEvent,
    DraftFields,
    DraftProblems,
    EventImage,
    PublishedDraft,
    SavedDraftFields,
} from 'services/eventDrafts';
import { getApiErrorMessage, getFieldErrors, isNotFound, isRateLimited } from 'utils/apiError';
import type { FieldError } from 'utils/apiError';
import { apiErrorStatus } from 'utils/apiErrorStatus';
import { eventFormFromSaved, imagesFromSaved, isAsked, readEventForm } from './eventForm';
import type { EventForm } from './eventForm';
import { unpickedEntryFee } from './eventFormMoney';
import { changedFields, copyField, isSameValue, keysIn, pickFields } from './savedFields';
import type { EventFormReading, SavedField, UnsavedFields } from './savedFields';
import { formField } from './publishProblems';

// One event being filled in: its form, saving it as a Draft Event, and publishing that. Everything that touches the
// saved Draft Event goes through its queue, so saves arrive one at a time and in order.

const SAVE_AFTER_MS = 3000;
const RETRY_AFTER_MS = [5000, 10_000, 20_000, 40_000, 60_000];

export type Saving =
    | { state: 'idle' }
    | { state: 'saving' }
    /** `willRetry` is false when trying again can't help until the host does something. */
    | { state: 'failed'; message: string; willRetry: boolean }
    /** The Draft Event was published or deleted somewhere else, so nothing can be saved any more. */
    | { state: 'gone' };

/**
 * What would stop the event from being published, by the API's last answer about the saved form.
 * `state` is how the latest check is going: the answer before it stays until there's a new one.
 */
export type PublishCheck = DraftProblems & { state: 'none' | 'checking' | 'checked' | 'failed' };

export type Publishing =
    | { state: 'idle' }
    | { state: 'publishing' }
    | { state: 'published' }
    /** The Draft Event is as it was. */
    | { state: 'refused'; message: string };

/** How the latest upload or removal of an image is going. A failed one left the image as it was. */
export type ImageChange =
    { state: 'idle' } | { state: 'uploading' } | { state: 'removing' } | { state: 'failed'; message: string };

export type EventFormSnapshot = {
    form: EventForm;
    draftId: string | null;
    saving: Saving;
    hasUnsavedEdits: boolean;
    /** What a save had to leave out and why, by field. Only what it has already come across. */
    problems: UnsavedFields;
    check: PublishCheck;
    publishing: Publishing;
    imageChanges: Record<EventImage, ImageChange>;
};

export class EventFormSession {
    private form: EventForm;
    private draftId: string | null = null;
    private saved: SavedDraftFields = {};
    private saving: Saving = { state: 'idle' };
    private isEdited = false;
    private isWanted = false;
    private isDisposed = false;
    private failures = 0;
    private timer: ReturnType<typeof setTimeout> | null = null;
    private queue: Promise<unknown> = Promise.resolve();
    private readonly refused = new Map<SavedField, { value: unknown; reason: string }>();
    private noticed = new Set<SavedField>();
    private readonly listeners = new Set<() => void>();
    private readonly startListeners = new Set<(draftId: string) => void>();
    private checked: PublishCheck = { state: 'none', errors: [], refusals: [] };
    private checksStarted = 0;
    private publishing: Publishing = { state: 'idle' };
    /** What only publishing finds, such as a name refused by moderation, and the value it was about. */
    private foundByPublishing: { error: FieldError; value: unknown }[] = [];
    private imageChanges: Record<EventImage, ImageChange> = { banner: { state: 'idle' }, header: { state: 'idle' } };
    private snapshot: EventFormSnapshot;

    /** `draft` is the Draft Event the form came from, or null for one that isn't saved yet. */
    constructor(form: EventForm, draft: DraftEvent | null = null) {
        this.form = form;
        if (draft) {
            this.draftId = draft.id;
            this.saved = draft.form;
        }
        this.snapshot = this.takeSnapshot();
    }

    getSnapshot = (): EventFormSnapshot => this.snapshot;

    subscribe = (listener: () => void): (() => void) => {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    };

    /** Calls back when the Draft Event is first created, before anything that waited for it goes on. */
    onDraftStarted = (listener: (draftId: string) => void): (() => void) => {
        this.startListeners.add(listener);
        return () => this.startListeners.delete(listener);
    };

    edit = (changes: Partial<EventForm>): void => {
        const before = this.form;
        this.form = { ...before, ...changes };
        this.isEdited = true;
        this.dropProblemsHiddenSince(before);
        const { unsaved } = this.read();
        this.noticed = new Set([...this.noticed].filter((field) => field in unsaved));
        if (this.draftId) this.saveAfter(SAVE_AFTER_MS);
        this.notify();
    };

    /**
     * Saves what changed, once the saves before it are done. Never throws: the snapshot says how it
     * went. Before there's a Draft Event it does nothing, unless `start` asks for one.
     */
    save = ({ start = false }: { start?: boolean } = {}): Promise<void> => this.enqueue(() => this.saveChanges(start));

    /**
     * Saves everything, creating the Draft Event if there isn't one, then runs the action before any
     * later save. Throws without running it if the save failed.
     */
    withDraft = <T>(action: (draftId: string) => Promise<T>): Promise<T> =>
        this.enqueue(async () => {
            await this.saveChanges(true);
            if (this.saving.state === 'failed') throw new Error(this.saving.message);
            if (this.saving.state === 'gone' || !this.draftId) throw new Error('This draft event is gone.');
            return action(this.draftId);
        });

    /**
     * Takes over what the API changed by itself, and leaves the host's other edits alone. Call it
     * inside a withDraft action.
     */
    adopt = (draft: DraftEvent): void => {
        const before = eventFormFromSaved(this.saved);
        const after = eventFormFromSaved(draft.form);
        this.form = { ...this.form };
        keysIn(after)
            // As text, since a list read twice is never the same list.
            .filter((key) => JSON.stringify(after[key]) !== JSON.stringify(before[key]))
            .forEach((key) => copyField(after, this.form, key));
        this.saved = draft.form;
        // A start that waited for the venue's timezone can be saved from now on.
        if (this.hasUnsaved()) {
            this.isEdited = true;
            this.saveAfter(SAVE_AFTER_MS);
        }
        this.notify();
    };

    /**
     * Uploads one of the event's images, or removes it with null, creating the Draft Event if there
     * isn't one. Never throws: the snapshot says how it went. Does nothing while that image is changing.
     */
    changeImage = async (image: EventImage, file: File | null): Promise<void> => {
        if (isChanging(this.imageChanges[image])) return;
        this.setImageChange(image, { state: file ? 'uploading' : 'removing' });
        try {
            await this.withDraft(async (draftId) => {
                const images = await (file ? uploadDraftImage(draftId, image, file) : removeDraftImage(draftId, image));
                this.form = { ...this.form, ...imagesFromSaved(images) };
            });
            this.setImageChange(image, { state: 'idle' });
        } catch (error) {
            const isUnsaved = this.saving.state === 'failed' || this.saving.state === 'gone';
            this.setImageChange(image, {
                state: 'failed',
                message: isUnsaved ? UNSAVED_BEFORE_IMAGE : whyImageNotChanged(error, file !== null),
            });
            if (!isUnsaved && isNotFound(error)) this.fail(error);
        }
    };

    /**
     * Saves what changed, then asks the API what would stop the event from being published. Never
     * throws: the snapshot has the answer. Does nothing more while there's no Draft Event.
     */
    check = async (): Promise<void> => {
        if (this.publishing.state === 'refused') this.publishing = { state: 'idle' };
        await this.save();
        await this.checkSaved();
    };

    /**
     * Saves everything and publishes it. Null if it wasn't, and then the snapshot says why. Another
     * call while it's on its way, or once it's published, does nothing.
     */
    publish = async (): Promise<PublishedDraft | null> => {
        if (this.publishing.state === 'publishing' || this.publishing.state === 'published') return null;
        this.setPublishing({ state: 'publishing' });
        try {
            return await this.withDraft(async (draftId) => {
                // Publishing would post what was saved before instead.
                if (this.hasUnsaved()) {
                    this.setPublishing({ state: 'refused', message: UNSAVED_VALUES });
                    return null;
                }
                if (unpickedEntryFee(this.saved)) {
                    this.setPublishing({ state: 'refused', message: FIX_WHAT_IS_LISTED });
                    this.setChecked({ ...this.checked, errors: this.withUnpickedEntryFee(this.checked.errors) });
                    return null;
                }
                const published = await publishEventDraft(draftId);
                this.clearTimer();
                this.setPublishing({ state: 'published' });
                return published;
            });
        } catch (error) {
            await this.explainRefusal(error);
            return null;
        }
    };

    /** Stops saving by itself. A save already on its way still finishes. */
    dispose = (): void => {
        this.isDisposed = true;
        this.clearTimer();
    };

    private enqueue<T>(task: () => Promise<T>): Promise<T> {
        const result = this.queue.then(task);
        this.queue = result.catch(() => undefined);
        return result;
    }

    private async saveChanges(start: boolean): Promise<void> {
        if (this.publishing.state === 'published') return;
        this.isWanted ||= start;
        this.clearTimer();
        const { values, unsaved } = this.read();
        this.noticed = new Set(keysIn(unsaved));
        const changes = changedFields(values, this.saved);
        const hasNothingToSend = this.draftId ? keysIn(changes).length === 0 : !this.isWanted;
        if (this.saving.state === 'gone' || hasNothingToSend) {
            if (this.saving.state === 'failed') this.saving = { state: 'idle' };
            this.failures = 0;
            if (this.draftId && keysIn(unsaved).length === 0) this.isEdited = false;
            this.notify();
            return;
        }

        this.saving = { state: 'saving' };
        this.notify();
        let answer: DraftEvent;
        try {
            answer = await this.send(changes);
        } catch (error) {
            if (this.refuse(error, changes)) {
                await this.saveChanges(start);
                return;
            }
            this.fail(error);
            return;
        }
        this.failures = 0;
        this.saved = { ...this.saved, ...changes };
        // The API drops the match picked for another address.
        if ('address' in changes) this.adopt(answer);
        this.saving = { state: 'idle' };
        // Edits made while this save was on its way.
        this.isEdited = this.hasUnsaved();
        if (this.isEdited) this.saveAfter(SAVE_AFTER_MS);
        this.notify();
    }

    private async send(changes: DraftFields): Promise<DraftEvent> {
        if (this.draftId) {
            return saveEventDraft(this.draftId, changes);
        }
        const draft = await startEventDraft(changes);
        const { id } = draft;
        this.draftId = id;
        // First, as a listener puts it in the URL and the leave guard compares the two.
        this.notify();
        this.startListeners.forEach((listener) => listener(id));
        return draft;
    }

    /** Whether the API refused some of the values sent, so the rest can still be saved without them. */
    private refuse(error: unknown, sent: DraftFields): boolean {
        const refusals = refusedFields(error, sent);
        refusals.forEach(({ field, reason }) => this.refused.set(field, { value: sent[field], reason }));
        return refusals.length > 0;
    }

    private fail(error: unknown): void {
        if (this.draftId && isNotFound(error)) {
            this.saving = { state: 'gone' };
        } else {
            const willRetry = canPass(error);
            this.saving = { state: 'failed', message: getApiErrorMessage(error), willRetry };
            if (willRetry) {
                this.saveAfter(RETRY_AFTER_MS[Math.min(this.failures, RETRY_AFTER_MS.length - 1)]);
                this.failures += 1;
            }
        }
        this.notify();
    }

    private async checkSaved(): Promise<void> {
        if (!this.draftId || this.saving.state === 'gone' || this.publishing.state === 'published') return;
        this.checksStarted += 1;
        const thisCheck = this.checksStarted;
        this.setChecked({ ...this.checked, state: 'checking' });
        // The API would answer for an older form.
        const answer = this.saving.state === 'failed' ? null : await checkEventDraft(this.draftId).catch(() => null);
        if (thisCheck !== this.checksStarted) return;
        if (!answer) {
            this.setChecked({ ...this.checked, state: 'failed' });
            return;
        }
        this.foundByPublishing = this.foundByPublishing.filter(
            ({ error, value }) =>
                isSame(value, this.savedValue(error.field)) && !answer.errors.some((found) => isSame(found, error)),
        );
        this.setChecked({
            state: 'checked',
            errors: this.withUnpickedEntryFee([...answer.errors, ...this.foundByPublishing.map(({ error }) => error)]),
            refusals: answer.refusals,
        });
    }

    /** The next check answers for the new kind of event, but until then nothing says these are about the old one. */
    private dropProblemsHiddenSince(before: EventForm): void {
        const isStillAsked = ({ field }: FieldError) =>
            !isAsked(before, formField(field)) || isAsked(this.form, formField(field));
        this.checked = { ...this.checked, errors: this.checked.errors.filter(isStillAsked) };
        this.foundByPublishing = this.foundByPublishing.filter(({ error }) => isStillAsked(error));
    }

    private withUnpickedEntryFee(errors: FieldError[]): FieldError[] {
        const unpicked = unpickedEntryFee(this.saved);
        // It says what to do about any other problem with the fee too.
        return unpicked ? [...errors.filter(({ field }) => field !== unpicked.field), unpicked] : errors;
    }

    private async explainRefusal(error: unknown): Promise<void> {
        if (this.saving.state === 'failed' || this.saving.state === 'gone') {
            this.setPublishing({
                state: 'refused',
                message: `${NOT_PUBLISHED} Your latest changes have to be saved first.`,
            });
            return;
        }
        const errors = getFieldErrors(error);
        this.setPublishing({
            state: 'refused',
            message: errors.length > 0 ? FIX_WHAT_IS_LISTED : whyNotPublished(error),
        });
        if (errors.length > 0) {
            this.foundByPublishing = errors.map((found) => ({ error: found, value: this.savedValue(found.field) }));
            this.setChecked({ state: 'checked', errors, refusals: [] });
        }
        // A refusal can hide other problems, and only a check tells which ones it finds itself.
        if (!isNotFound(error)) await this.checkSaved();
    }

    private savedValue(field: string): unknown {
        return new Map<string, unknown>(Object.entries(this.saved)).get(field);
    }

    private setChecked(checked: PublishCheck): void {
        this.checked = checked;
        this.notify();
    }

    private setPublishing(publishing: Publishing): void {
        this.publishing = publishing;
        this.notify();
    }

    private setImageChange(image: EventImage, change: ImageChange): void {
        this.imageChanges = { ...this.imageChanges, [image]: change };
        this.notify();
    }

    // Counted from the first edit, not the last, or a host who never stops typing would never be saved.
    private saveAfter(delay: number): void {
        if (this.timer || this.isDisposed || this.saving.state === 'gone') return;
        this.timer = setTimeout(() => void this.save(), delay);
    }

    private clearTimer(): void {
        if (this.timer) clearTimeout(this.timer);
        this.timer = null;
    }

    private read(): EventFormReading {
        const { values, unsaved } = readEventForm(this.form);
        const isRefused = (field: SavedField) => {
            const refusal = this.refused.get(field);
            return !!refusal && isSameValue(field, values[field], refusal.value);
        };
        for (const [field, { reason }] of this.refused) {
            if (field in values && isRefused(field) && isAsked(this.form, field)) {
                unsaved[field] = { reason, isRefused: true };
            }
        }
        return { values: pickFields(values, (field) => !(field in unsaved) && !isRefused(field)), unsaved };
    }

    private hasUnsaved(): boolean {
        const { values, unsaved } = this.read();
        return keysIn(unsaved).length > 0 || keysIn(changedFields(values, this.saved)).length > 0;
    }

    private takeSnapshot(): EventFormSnapshot {
        const { unsaved } = this.read();
        const problems: UnsavedFields = {};
        keysIn(unsaved)
            .filter((field) => this.noticed.has(field))
            .forEach((field) => copyField(unsaved, problems, field));
        return {
            form: this.form,
            draftId: this.draftId,
            saving: this.saving,
            hasUnsavedEdits:
                this.publishing.state !== 'published' &&
                ((this.isEdited && this.hasUnsaved()) || Object.values(this.imageChanges).some(isChanging)),
            problems,
            check: this.checked,
            publishing: this.publishing,
            imageChanges: this.imageChanges,
        };
    }

    private notify(): void {
        this.snapshot = this.takeSnapshot();
        this.listeners.forEach((listener) => listener());
    }
}

export const isChanging = ({ state }: ImageChange): boolean => state === 'uploading' || state === 'removing';

const UNSAVED_BEFORE_IMAGE = "The image wasn't changed. Your latest changes have to be saved first.";

const whyImageNotChanged = (error: unknown, isUpload: boolean): string =>
    // The usual message says to wait a minute, but uploads are limited by the hour.
    isUpload && isRateLimited(error)
        ? "You've uploaded too many images in the last hour. Try again later."
        : getApiErrorMessage(error);

const NOT_PUBLISHED = "Your event wasn't published.";
const FIX_WHAT_IS_LISTED = `${NOT_PUBLISHED} Fix what's listed above, then try again.`;
const UNSAVED_VALUES = `${NOT_PUBLISHED} Some of what you entered isn't saved. Fix what's listed above, then try again.`;

const whyNotPublished = (error: unknown): string => {
    if (isNotFound(error)) {
        return 'This Draft Event is gone. It may already be published, so check your Event Dashboard before you post it again.';
    }
    const status = apiErrorStatus(error);
    // It may have been published all the same.
    return status === undefined || status >= 500
        ? "We didn't hear back, so we can't tell if your event was published. Try again: it won't be posted twice."
        : `${NOT_PUBLISHED} ${getApiErrorMessage(error)}`;
};

const isSame = (one: unknown, other: unknown): boolean => JSON.stringify(one) === JSON.stringify(other);

/** No answer, a server error, too many requests, or a login that's about to be renewed. */
const canPass = (error: unknown): boolean => {
    const status = apiErrorStatus(error);
    return status === undefined || status >= 500 || status === 401 || isRateLimited(error);
};

/** FastAPI names a field it refuses as the second part of its `loc`: ["body", "externalUrl"]. */
const refusedFields = (error: unknown, sent: DraftFields): { field: SavedField; reason: string }[] => {
    if (apiErrorStatus(error) !== 422) return [];
    return problemsIn(error).flatMap(({ name, reason }) => {
        const field = keysIn(sent).find((sentField) => sentField === name);
        return field ? [{ field, reason }] : [];
    });
};

type ValidationError = { response: { data: { detail: { loc: unknown[]; msg: string }[] } } };

const isValidationError = (error: unknown): error is ValidationError => {
    if (typeof error !== 'object' || error === null || !('response' in error)) return false;
    const { response } = error;
    if (typeof response !== 'object' || response === null || !('data' in response)) return false;
    const { data } = response;
    return typeof data === 'object' && data !== null && 'detail' in data && Array.isArray(data.detail);
};

const problemsIn = (error: unknown): { name: unknown; reason: string }[] =>
    isValidationError(error)
        ? error.response.data.detail.map(({ loc, msg }) => ({
              name: loc[1],
              reason: msg.replace(/^Value error, /, ''),
          }))
        : [];
