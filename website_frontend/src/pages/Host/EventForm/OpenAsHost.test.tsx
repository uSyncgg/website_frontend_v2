import { screen } from '@testing-library/react';
import { click, next, openForm, savedTournament, setUpEventFormPage, type } from 'test/eventFormPage';
import {
    apiError,
    DEFAULT_PROFILE,
    failNext,
    haveDraft,
    holdSwitches,
    hostProfile,
    playerProfile,
    savedDraft,
    signInAs,
    switchesSent,
} from 'test/fakeEventApi';
import { refreshLoginToken } from 'test/fakeLogin';
import { settle } from 'test/settle';
import { HOSTING_DASHBOARD_PATH } from 'utils/hostEvents';

jest.mock('services/apiClient', () => require('test/fakeEventApi'));
jest.mock('services/supabaseClient', () => require('test/fakeLogin'));

setUpEventFormPage();

const venueProfile = { ...hostProfile, type: 'venue' as const, username: 'The Hall', public_id: 'venuepub' };
const COULDNT_SWITCH = "We couldn't switch to your host profile";
const openAndSettle = async (search?: string) => {
    const view = await openForm(search);
    for (let load = 0; load < 3; load += 1) await settle();
    return view;
};
const eventName = () => screen.getByLabelText('Event name');

describe("the form's own address, viewing as another profile", () => {
    beforeEach(() => signInAs({ profiles: [playerProfile, hostProfile] }));

    it('switches to the host profile, and keeps what the link fills in', async () => {
        const view = await openAndSettle('?profile=hostpub&type=lan&game=Halo');
        expect(switchesSent()).toEqual(['host']);
        expect(screen.getByRole('radio', { name: /LAN/ })).toBeChecked();
        expect(screen.getByLabelText('Game')).toHaveValue('halo');
        expect(view.address()).toBe('/host/events/new?profile=hostpub&type=lan&game=Halo');
    });

    it('switches before opening a Draft Event too', async () => {
        haveDraft('draft-1', savedTournament);
        await openAndSettle('?draft=draft-1');
        expect(switchesSent()).toEqual(['host']);
        expect(eventName()).toHaveValue('Friday Cup');
    });

    it('waits for the switch, so nothing is typed into a form that reloads', async () => {
        const finishSwitch = holdSwitches();
        await openAndSettle();
        expect(screen.queryByLabelText('Event name')).not.toBeInTheDocument();
        finishSwitch();
        await settle();
        await settle();
        expect(eventName()).toBeInTheDocument();
        expect(switchesSent()).toEqual(['host']);
    });

    it("says why it couldn't switch, and tries again", async () => {
        failNext('patch', DEFAULT_PROFILE, apiError(409, 'That profile is being deleted.'));
        await openAndSettle();
        expect(screen.getByRole('alert')).toHaveTextContent(COULDNT_SWITCH);
        expect(screen.getByRole('alert')).toHaveTextContent('That profile is being deleted.');
        expect(screen.queryByLabelText('Event name')).not.toBeInTheDocument();

        await click('button', 'Try again');
        await settle();
        expect(eventName()).toBeInTheDocument();
    });

    it('shows a host with 10 Draft Events which to publish or delete', async () => {
        for (let count = 1; count <= 10; count += 1) haveDraft(`draft-${count}`, { name: `Cup ${count}` });
        const view = await openAndSettle();
        expect(view.address()).toBe(HOSTING_DASHBOARD_PATH);
        expect(screen.getByRole('status')).toHaveTextContent('Publish or delete one to start another');
        expect(screen.getByRole('link', { name: 'Cup 1' })).toBeInTheDocument();
    });

    it('keeps what is typed through a login token refresh, and does not switch again', async () => {
        await openAndSettle();
        type('Event name', 'Friday Cup');
        await refreshLoginToken();
        await settle();
        expect(eventName()).toHaveValue('Friday Cup');
        expect(switchesSent()).toEqual(['host']);
    });
});

it('leaves a host already viewing as one alone', async () => {
    signInAs({ profiles: [hostProfile, playerProfile] });
    await openAndSettle();
    expect(eventName()).toBeInTheDocument();
    expect(switchesSent()).toEqual([]);
});

describe('a venue profile', () => {
    it("can't open the form", async () => {
        signInAs({ profiles: [venueProfile] });
        await openAndSettle('?profile=venuepub&type=lan&game=Halo');
        expect(screen.getByRole('alert')).toHaveTextContent('You need a host profile to post events');
        expect(screen.queryByLabelText('Event name')).not.toBeInTheDocument();
        expect(switchesSent()).toEqual([]);
    });

    it("is switched to the account's host profile, which the event is posted as", async () => {
        signInAs({ profiles: [venueProfile, hostProfile] });
        await openAndSettle('?profile=venuepub');
        type('Event name', 'Friday Cup');
        await next();
        expect(switchesSent()).toEqual(['host']);
        expect(savedDraft('draft-1')?.hostProfile).toBe('hostpub');
    });
});
