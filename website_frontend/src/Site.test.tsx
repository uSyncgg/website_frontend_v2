import { screen } from '@testing-library/react';
import { click, next, openStep, pick, setUpEventFormPage, stepTitle, type, publish } from 'test/eventFormPage';
import {
    haveFullEvent,
    haveTournamentPage,
    playerProfile,
    hostProfile,
    savedDraft,
    signInAs,
    switchesSent,
} from 'test/fakeEventApi';
import { hostedEvent } from 'test/hostedEvent';
import { renderPages } from 'test/renderPages';
import { settleAll } from 'test/settle';
import { tournamentPage } from 'test/tournamentPage';
import { Site } from './Site';

// Posting an event the way a host does: from the navbar, through the site's own routes, to where they land.

jest.mock('services/apiClient', () => require('test/fakeEventApi'));
jest.mock('services/supabaseClient', () => require('test/fakeLogin'));
// Jest can't draw a map.
jest.mock('components/LanMap/LanMap', () => ({ LanMap: () => null }));

setUpEventFormPage();
// jsdom can't scroll.
beforeEach(() => jest.spyOn(window, 'scrollTo').mockImplementation(() => {}));

const postYourEvent = async () => {
    const view = renderPages(<Site />, ['/more/FAQ']);
    await settleAll();
    await click('link', 'Post Your Event');
    await settleAll();
    return view;
};
const fillInBasics = (hosting: RegExp) => {
    pick(hosting);
    pick(/^Tournament/);
    type('Event name', 'Friday Cup');
    type('Team size', '4v4');
    type('Start date', '2027-03-05');
    type('Start time', '19:00');
};
const reviewAndPublish = async () => {
    await openStep(/Review/);
    await settleAll();
    await publish();
};

it('posts a listed tournament, and lands on its Event Page', async () => {
    haveTournamentPage(tournamentPage({ name: 'Friday Cup', path: '/friday-cup' }));
    const view = await postYourEvent();
    expect(view.address()).toBe('/host/events/new');
    fillInBasics(/Listed on uSync/);
    type('Link to your event', 'https://example.gg/friday-cup');
    await next();
    type('Matches are best of', '3');
    await next();
    pick(/Free/);
    pick(/None/);
    await reviewAndPublish();

    expect(view.address()).toBe('/tournaments/friday-cup');
    expect(screen.getByRole('heading', { level: 2, name: 'Friday Cup' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Join Now' })).toHaveAttribute('href', 'https://example.gg/friday-cup');
    expect(savedDraft('draft-1')).toBeUndefined();
});

it("posts a hosted event from a player's view, and lands on its manage page", async () => {
    signInAs({ profiles: [playerProfile, hostProfile] });
    haveFullEvent(hostedEvent({ id: 'bracket-1', name: 'Friday Cup', stage: 'registration' }));
    const view = await postYourEvent();
    expect(switchesSent()).toEqual(['host']);
    fillInBasics(/Hosted on uSync/);
    await next();
    expect(stepTitle()).toBe('Format');
    type('Which Call of Duty game', 'black_ops_7');
    type('Game mode', 'hardpoint');
    type('Ruleset', 'cdl');
    await openStep(/Entry fee/);
    pick(/Free/);
    await reviewAndPublish();

    expect(view.address()).toBe('/host/events/bracket-1');
    expect(screen.getByRole('heading', { level: 1, name: 'Friday Cup' })).toBeInTheDocument();
});

it('goes back to the page the host came from', async () => {
    const view = await postYourEvent();
    await view.goBack();
    await settleAll();
    expect(view.address()).toBe('/more/FAQ');
});

it.each([
    ['the old address', '/more/eventhost', '/host/events/new'],
    ['the address of the events a host runs', '/host/events', '/dashboard?tab=hosting'],
])('still opens from %s', async (_, saved, opens) => {
    const view = renderPages(<Site />, [saved]);
    await settleAll();
    expect(view.address()).toBe(opens);
});

it.each([
    ["an event's passes", '/passes/big-lan', 'Event Passes'],
    ["an event's passes, when its path has several parts", '/passes/series/big-lan', 'Event Passes'],
    ['a pass order to pay for', '/passes/order/order-1/payment', 'Payment'],
    ["a pass order's receipt", '/passes/order/order-1/receipt', 'Finalizing Your Payment'],
])('opens %s', async (_, address, heading) => {
    renderPages(<Site />, [address]);
    await settleAll();
    expect(screen.getByRole('heading', { level: 1, name: heading })).toBeInTheDocument();
});

it("goes on from a wallet link to the wallet on the user's own profile", async () => {
    const view = renderPages(<Site />, ['/profile#wallet']);
    await settleAll();
    expect(view.address()).toBe('/profile/hostpub/HostCo');
    expect(view.hash()).toBe('#wallet');
});
