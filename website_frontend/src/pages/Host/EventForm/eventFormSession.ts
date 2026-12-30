import { saveEventDraft, startEventDraft } from 'services/eventDrafts';
import type { DraftEvent, DraftFields, SavedDraftFields } from 'services/eventDrafts';
import { getApiErrorMessage, isNotFound, isRateLimited } from 'utils/apiError';
import { apiErrorStatus } from 'utils/apiErrorStatus';
import {
    changedFields,
    copyField,
    eventFormFromSaved,
    isSameValue,
    keysIn,
    pickFields,
    readEventForm,
} from './eventForm';
import type { EventForm, EventFormReading, SavedField, UnsavedFields } from './eventForm';

// One event being filled in: its form, and saving it as a Draft Event. Everything that touches the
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

export type EventFormSnapshot = {
    form: EventForm;
    draftId: string | null;
    saving: Saving;
    hasUnsavedEdits: boolean;
    /** What a save had to leave out and why, by field. Only what it has already come across. */
    problems: UnsavedFields;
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
        this.form = { ...this.form, ...changes };
        this.isEdited = true;
        const { unsaved } = this.read();
        this.noticed = new Set([...this.noticed].filter((field) => field in unsaved));
        if (this.draftId) this.saveAfter(SAVE_AFTER_MS);
        this.publish();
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
            .filter((key) => after[key] !== before[key])
            .forEach((key) => copyField(after, this.form, key));
        this.saved = draft.form;
        this.publish();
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
            this.publish();
            return;
        }

        this.saving = { state: 'saving' };
        this.publish();
        try {
            await this.send(changes);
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
        this.saving = { state: 'idle' };
        // Edits made while this save was on its way.
        this.isEdited = this.hasUnsaved();
        if (this.isEdited) this.saveAfter(SAVE_AFTER_MS);
        this.publish();
    }

    private async send(changes: DraftFields): Promise<void> {
        if (this.draftId) {
            await saveEventDraft(this.draftId, changes);
            return;
        }
        const { id } = await startEventDraft(changes);
        this.draftId = id;
        // First, as a listener puts it in the URL and the leave guard compares the two.
        this.publish();
        this.startListeners.forEach((listener) => listener(id));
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
        this.publish();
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
        for (const field of keysIn(values)) {
            const refusal = this.refused.get(field);
            if (refusal && isSameValue(field, values[field], refusal.value)) {
                unsaved[field] = { reason: refusal.reason, isRefused: true };
            }
        }
        return { values: pickFields(values, (field) => !(field in unsaved)), unsaved };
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
            hasUnsavedEdits: this.isEdited && this.hasUnsaved(),
            problems,
        };
    }

    private publish(): void {
        this.snapshot = this.takeSnapshot();
        this.listeners.forEach((listener) => listener());
    }
}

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
