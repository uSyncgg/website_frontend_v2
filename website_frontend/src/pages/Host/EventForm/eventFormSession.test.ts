import type { DraftEvent } from 'services/eventDrafts';
import { failSaves, holdSaves, offline, savedDraft, savesSent } from 'test/fakeEventApi';
import { blankEventForm } from './eventForm';
import { EventFormSession } from './eventFormSession';

// What an address pick or an image upload relies on: neither is on a step yet.
jest.mock('services/apiClient', () => require('test/fakeEventApi'));

const newEvent = () => new EventFormSession(blankEventForm({ hostProfile: 'hostpub', eventType: 'tournament' }));

const draftWith = (id: string, changes: DraftEvent['form']): DraftEvent => ({
    id,
    form: { ...savedDraft(id), ...changes },
    createdAt: '2027-01-01T12:00:00Z',
    updatedAt: '2027-01-01T12:00:00Z',
});

describe('an action that needs the Draft Event', () => {
    it('creates it first, waits for the save on its way, and goes before later saves', async () => {
        const session = newEvent();
        const release = holdSaves();
        const steps: string[] = [];
        session.edit({ name: 'Friday Cup' });

        const action = session.withDraft(async (draftId) => {
            steps.push(`${draftId} saved as ${savedDraft(draftId)?.name}`);
            session.edit({ name: 'Saturday Cup' });
        });
        const laterSave = session.save().then(() => steps.push(`then ${savedDraft('draft-1')?.name}`));
        expect(steps).toEqual([]);
        release();
        await Promise.all([action, laterSave]);

        expect(steps).toEqual(['draft-1 saved as Friday Cup', 'then Saturday Cup']);
        expect(savesSent().map(({ method }) => method)).toEqual(['post', 'patch']);
        session.dispose();
    });

    it("doesn't run when the save before it fails", async () => {
        const session = newEvent();
        failSaves(offline);
        const action = jest.fn();
        await expect(session.withDraft(action)).rejects.toThrow('Something went wrong');
        expect(action).not.toHaveBeenCalled();
        session.dispose();
    });

    it('takes over what the API changed, keeps edits made meanwhile, and sends neither back wrongly', async () => {
        const session = newEvent();
        session.edit({ name: 'Friday Cup', startDate: '2027-03-05', startTime: '19:00', timezone: 'America/New_York' });

        await session.withDraft(async (draftId) => {
            session.edit({ name: 'Saturday Cup' });
            session.adopt(draftWith(draftId, { startsAt: '2027-03-06T03:00:00Z', timezone: 'America/Los_Angeles' }));
        });

        expect(session.getSnapshot().form).toMatchObject({
            name: 'Saturday Cup',
            startTime: '19:00',
            timezone: 'America/Los_Angeles',
        });
        await session.save();
        expect(savesSent().at(-1)?.body).toEqual({ name: 'Saturday Cup' });
        session.dispose();
    });

    it("keeps a list edited meanwhile, which the API's answer has as it was", async () => {
        const session = newEvent();
        session.edit({ regions: ['NA'] });
        await session.withDraft(async (draftId) => {
            session.edit({ regions: ['NA', 'EU'] });
            session.adopt(draftWith(draftId, { timezone: 'America/Los_Angeles' }));
        });
        expect(session.getSnapshot().form.regions).toEqual(['NA', 'EU']);
        session.dispose();
    });
});
