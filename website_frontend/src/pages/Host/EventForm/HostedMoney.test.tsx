import { fireEvent, screen } from '@testing-library/react';
import { CurrentUserProvider } from 'hooks';
import { CreateEvent } from 'pages/Host/CreateEvent';
import type { SavedDraftFields } from 'services/eventDrafts';
import { clearWallet } from 'services/wallet';
import {
    click,
    next,
    NEW_YORK,
    openForm,
    openStep,
    pick,
    saveBodies,
    setUpEventFormPage,
    stepTitle,
    type,
} from 'test/eventFormPage';
import {
    failNext,
    haveDraft,
    haveWallet,
    offline,
    publishesSent,
    savedDraft,
    savesSent,
    walletTotal,
} from 'test/fakeEventApi';
import { renderPages } from 'test/renderPages';
import { passSeconds, settle } from 'test/settle';

jest.mock('services/apiClient', () => require('test/fakeEventApi'));
jest.mock('services/supabaseClient', () => require('test/fakeLogin'));

setUpEventFormPage();
// Every part of the site shares one copy of it.
beforeEach(() => clearWallet());

const unpriced: SavedDraftFields = {
    format: 'single_elim',
    platform: 'pc_allowed',
    bestOf: 3,
    maxEntrants: 16,
    noShowMinutes: 10,
    signupForm: { playerFields: ['Discord'], questions: [] },
    hostProfile: 'hostpub',
    hosting: 'hosted',
    eventType: 'tournament',
    name: 'Friday Cup',
    game: 'call_of_duty',
    teamSize: '4v4',
    startsAt: '2027-03-06T00:00:00Z',
    timezone: NEW_YORK,
    gameTitle: 'black_ops_7',
    gameMode: 'hardpoint',
    ruleset: 'cdl',
};
const guaranteed: SavedDraftFields = {
    ...unpriced,
    entryFeeCents: 0,
    prizeFunding: 'guaranteed',
    guaranteeCents: 10_000,
    payoutStructure: [5000, 3000, 2000],
};
const entryFunded: SavedDraftFields = {
    ...unpriced,
    entryFeeCents: 1234,
    prizeFunding: 'entry_funded',
    hostCutBps: 1500,
    payoutStructure: [7000, 3000],
};

const openAt = async (step: string, form: SavedDraftFields) => {
    haveDraft('draft-1', form);
    const view = await openForm(`?draft=draft-1&step=${step}`);
    await settle();
    await settle();
    return view;
};
const publish = async () => {
    await click('button', 'Publish');
    await settle();
    await settle();
};
const review = async () => {
    await openStep(/Review/);
    await settle();
};
const NOT_PICKED = "Pick Free or Paid, and add the entry fee if it's paid.";

type Settings = {
    teamSize: string;
    /** Null for no cap. */
    maxEntrants: string | null;
    fee: string | null;
    prize: 'Guaranteed by me' | 'From entry fees';
    guarantee?: string;
    hostCut?: string;
    placements?: string;
    shares?: string[];
};
const ORDINALS = ['1st', '2nd', '3rd'];

const typePrize = ({ prize, guarantee, hostCut, placements, shares = [] }: Settings) => {
    pick(new RegExp(prize));
    if (guarantee !== undefined) type('Guaranteed prize pool', guarantee);
    if (hostCut !== undefined) type('Your cut of the entry fees (%)', hostCut);
    if (placements !== undefined) type('Placements paid', placements);
    shares.forEach((share, index) => type(`${ORDINALS[index]} placement percent`, share));
};
const openCurrentForm = async (settings: Settings) => {
    renderPages(
        <CurrentUserProvider>
            <CreateEvent />
        </CurrentUserProvider>,
        ['/host/events/new?type=lan&game=Halo'],
    );
    await settle();
    await settle();
    await settle();
    type('Team size', settings.teamSize);
    if (settings.maxEntrants === null) fireEvent.click(screen.getByRole('checkbox', { name: 'No cap' }));
    else type(settings.teamSize === '1v1' ? 'Max players' : 'Max teams', settings.maxEntrants);
    if (settings.fee !== null) {
        pick(/Entry fee/);
        type('Entry fee per player', settings.fee);
    }
    typePrize(settings);
    await settle();
};
const openNewForm = async (settings: Settings) => {
    await openAt('entry-fee', {
        ...unpriced,
        teamSize: settings.teamSize,
        maxEntrants: settings.maxEntrants === null ? undefined : Number(settings.maxEntrants),
    });
    if (settings.fee === null) pick(/Free/);
    else {
        pick(/Paid/);
        type('Entry fee per player', settings.fee);
    }
    typePrize(settings);
    await settle();
};

// Worked out by hand: the fees paid in, 5% of that for uSync, the host's cut of what's left, and the
// rest split by placement, each rounded half up to the cent.
const PREVIEWS: [string, Settings, { says: string | null; places: string[] }][] = [
    [
        'from entry fees',
        { teamSize: '1v1', maxEntrants: '16', fee: '5', prize: 'From entry fees' },
        {
            says: 'With 16 players entered: $80.00 paid in, Platform Fee $4.00, you $7.60, prize pool $68.40.',
            places: ['$34.20', '$20.52', '$13.68'],
        },
    ],
    [
        'from the entry fees of whole teams',
        { teamSize: '4v4', maxEntrants: '10', fee: '12.34', prize: 'From entry fees', hostCut: '15', placements: '2' },
        {
            says: 'With 10 teams entered: $493.60 paid in, Platform Fee $24.68, you $70.34, prize pool $398.58.',
            places: ['$279.01', '$119.57'],
        },
    ],
    [
        'rounded at every step',
        { teamSize: '1v1', maxEntrants: '3', fee: '1.01', prize: 'From entry fees', hostCut: '33' },
        {
            says: 'With 3 players entered: $3.03 paid in, Platform Fee $0.15, you $0.95, prize pool $1.93.',
            places: ['$0.97', '$0.58', '$0.39'],
        },
    ],
    [
        'without a cap or a cut, winner takes all',
        { teamSize: '2v2', maxEntrants: null, fee: '1', prize: 'From entry fees', hostCut: '0', placements: '1' },
        {
            says: 'With 8 teams entered: $16.00 paid in, Platform Fee $0.80, you $0.00, prize pool $15.20.',
            places: ['$15.20'],
        },
    ],
    [
        'the highest fee and cut, over five places',
        { teamSize: '1v1', maxEntrants: '3', fee: '500', prize: 'From entry fees', hostCut: '50', placements: '5' },
        {
            says: 'With 3 players entered: $1,500.00 paid in, Platform Fee $75.00, you $712.50, prize pool $712.50.',
            places: ['$142.50', '$142.50', '$142.50', '$142.50', '$142.50'],
        },
    ],
    [
        'guaranteed, with an entry fee',
        { teamSize: '1v1', maxEntrants: '16', fee: '5', prize: 'Guaranteed by me', guarantee: '100' },
        {
            says: 'Prize pool $100.00, fixed however many players enter. With 16 players entered: $80.00 paid in, Platform Fee $4.00, you $76.00.',
            places: ['$50.00', '$30.00', '$20.00'],
        },
    ],
    [
        'guaranteed, with free entry and its own shares',
        {
            teamSize: '4v4',
            maxEntrants: '16',
            fee: null,
            prize: 'Guaranteed by me',
            guarantee: '75',
            shares: ['60', '25', '15'],
        },
        { says: 'Prize pool $75.00, fixed however many teams enter.', places: ['$45.00', '$18.75', '$11.25'] },
    ],
    [
        'shares that do not add up',
        {
            teamSize: '1v1',
            maxEntrants: '16',
            fee: '5',
            prize: 'From entry fees',
            shares: ['50', '30', '10'],
        },
        {
            says: 'With 16 players entered: $80.00 paid in, Platform Fee $4.00, you $7.60, prize pool $68.40.',
            places: [],
        },
    ],
    [
        'a fee that is not an amount',
        { teamSize: '1v1', maxEntrants: '16', fee: 'abc', prize: 'Guaranteed by me', guarantee: '100' },
        { says: null, places: [] },
    ],
    [
        'a fee below the lowest',
        { teamSize: '1v1', maxEntrants: '16', fee: '0.50', prize: 'From entry fees' },
        { says: null, places: [] },
    ],
    [
        'a cut above the highest',
        { teamSize: '1v1', maxEntrants: '16', fee: '5', prize: 'From entry fees', hostCut: '60' },
        { says: null, places: [] },
    ],
];

describe.each([
    ['the current form', openCurrentForm],
    ['the new form', openNewForm],
])('the prize pool preview on %s', (_form, open) => {
    it.each(PREVIEWS)('%s', async (_case, settings, { says, places }) => {
        await open(settings);
        const previews = screen.queryAllByText(/players entered:|teams entered:|fixed however many/);
        expect(previews.map((preview) => preview.textContent)).toEqual(
            says === null ? [] : [expect.stringContaining(says)],
        );
        expect(screen.queryAllByText(/^\$[\d,]+\.\d\d$/).map((amount) => amount.textContent)).toEqual(places);
    });
});

it('posts a paid event with a prize from its entry fees', async () => {
    const view = await openAt('entry-fee', unpriced);
    expect(screen.getByRole('radio', { name: 'Free' })).not.toBeChecked();
    expect(screen.getByRole('radio', { name: 'Paid' })).not.toBeChecked();
    pick(/Paid/);
    type('Entry fee per player', '12.34');
    expect(screen.getByText('$12.34 per player · $49.36 per team')).toBeInTheDocument();
    pick(/From entry fees/);
    type('Your cut of the entry fees (%)', '15');
    type('Placements paid', '2');
    await next();
    await settle();

    expect(savedDraft('draft-1')).toEqual(entryFunded);
    expect(screen.getByText('1st 70%, 2nd 30%')).toBeInTheDocument();
    expect(screen.queryByText(/Publishing takes/)).not.toBeInTheDocument();
    await publish();
    expect(view.address()).toBe('/host/events/bracket-1');
    expect(walletTotal()).toBe(0);
});

it('posts a guaranteed prize, and takes what Review says from the wallet', async () => {
    haveWallet({ depositedCents: 6000, earningsCents: 9000 });
    const view = await openAt('entry-fee', { ...unpriced, prize: 'A trophy' });
    pick(/Free/);
    expect(screen.queryByRole('radio', { name: 'From entry fees' })).not.toBeInTheDocument();
    pick(/Guaranteed by me/);
    type('Guaranteed prize pool', '100');
    await settle();
    expect(screen.getByText('Your wallet: $150.00.')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Add funds' })).not.toBeInTheDocument();
    await next();
    await settle();

    expect(savedDraft('draft-1')).toEqual(guaranteed);
    expect(screen.getByText(/Publishing takes \$100\.00 from your uSync wallet/)).toBeInTheDocument();
    await publish();
    expect(view.address()).toBe('/host/events/bracket-1');
    expect(walletTotal()).toBe(5000);
});

describe('an event whose host picked neither Free nor Paid', () => {
    it.each<[string, SavedDraftFields]>([
        ['with no prize', unpriced],
        ['with a guaranteed prize', { ...guaranteed, entryFeeCents: undefined }],
    ])("can't be published, though the API would post it as free: %s", async (_kind, saved) => {
        haveWallet({ depositedCents: 50_000 });
        await openAt('review', saved);
        expect(screen.getByRole('link', { name: /Entry fee & prize \(unfinished\)/ })).toBeInTheDocument();
        await publish();
        expect(publishesSent()).toEqual([]);
        expect(screen.getByRole('alert')).toHaveTextContent("Your event wasn't published. Fix what's listed above");

        await click('link', NOT_PICKED);
        expect(stepTitle()).toBe('Entry fee & prize');
        expect(screen.getByRole('radio', { name: 'Free' })).toHaveFocus();
        pick(/Free/);
        await review();
        expect(screen.queryByText(NOT_PICKED)).not.toBeInTheDocument();
        await publish();
        expect(publishesSent()).toHaveLength(1);
    });

    it("can't be published when the check couldn't be made either", async () => {
        failNext('get', '/event-drafts/draft-1/problems', offline);
        await openAt('review', unpriced);
        expect(screen.queryByText(NOT_PICKED)).not.toBeInTheDocument();
        await publish();
        expect(publishesSent()).toEqual([]);
        expect(screen.getByRole('link', { name: NOT_PICKED })).toBeInTheDocument();
    });

    it("can't be published as paid without an amount, whatever it was before", async () => {
        await openAt('entry-fee', { ...unpriced, entryFeeCents: 0 });
        pick(/Paid/);
        await review();
        expect(screen.getByRole('link', { name: NOT_PICKED })).toBeInTheDocument();
        await publish();
        expect(publishesSent()).toEqual([]);
    });
});

describe('the wallet', () => {
    it('is short: the step and Review say so, and adding funds saves everything first', async () => {
        haveWallet({ depositedCents: 4000 });
        const view = await openAt('entry-fee', { ...unpriced, entryFeeCents: 0 });
        pick(/Guaranteed by me/);
        type('Guaranteed prize pool', '100');
        type('Placements paid', '2');
        await settle();
        expect(screen.getByText(/That's \$60\.00 short of your guaranteed prize/)).toBeInTheDocument();
        await click('link', 'Add funds');
        await settle();
        expect(view.address()).toBe('/profile');

        await view.goBack();
        await settle();
        await settle();
        await settle();
        expect(stepTitle()).toBe('Entry fee & prize');
        expect(screen.getByLabelText('Guaranteed prize pool')).toHaveValue('100');
        expect(screen.getByLabelText('1st placement percent')).toHaveValue(70);
        await review();
        expect(screen.getByText(/That's \$60\.00 short of your guaranteed prize/)).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Add funds' })).toHaveAttribute('href', '/profile#wallet');
    });

    it("turns out short when publishing: says why, shows what's in it now, and keeps the Draft Event", async () => {
        haveWallet({ depositedCents: 10_000 });
        const view = await openAt('review', guaranteed);
        expect(screen.queryByRole('link', { name: 'Add funds' })).not.toBeInTheDocument();
        haveWallet({ depositedCents: 2500 });
        await publish();
        expect(screen.getByRole('alert')).toHaveTextContent("your wallet doesn't have enough");
        expect(screen.getByText(/That's \$75\.00 short/)).toBeInTheDocument();
        expect(view.address()).toContain('step=review');
        expect(savedDraft('draft-1')).toEqual(guaranteed);
        expect(walletTotal()).toBe(2500);
    });

    it('is frozen: says so, and publishing is refused with the reason', async () => {
        haveWallet({ depositedCents: 50_000, frozen: true });
        await openAt('review', guaranteed);
        expect(screen.getByText(/It's frozen after a disputed deposit/)).toBeInTheDocument();
        await publish();
        expect(screen.getByRole('alert')).toHaveTextContent('Your wallet is frozen after a disputed deposit');
        expect(savedDraft('draft-1')).toEqual(guaranteed);
    });

    it("can't be loaded: says it can't tell", async () => {
        failNext('get', '/wallet', offline);
        await openAt('entry-fee', guaranteed);
        expect(screen.getByText(/We couldn't load your wallet/)).toBeInTheDocument();
    });
});

describe('coming back', () => {
    it('has every money setting as it was, and saves nothing by itself', async () => {
        await openAt('entry-fee', { ...entryFunded, guaranteeCents: 10_000 });
        expect(screen.getByRole('radio', { name: 'Paid' })).toBeChecked();
        expect(screen.getByLabelText('Entry fee per player')).toHaveValue('12.34');
        expect(screen.getByRole('radio', { name: 'From entry fees' })).toBeChecked();
        expect(screen.getByLabelText('Your cut of the entry fees (%)')).toHaveValue('15');
        expect(screen.getByLabelText('Placements paid')).toHaveValue('2');
        expect(screen.getByLabelText('1st placement percent')).toHaveValue(70);
        expect(screen.getByLabelText('2nd placement percent')).toHaveValue(30);
        await passSeconds(5);
        expect(savesSent()).toEqual([]);
        pick(/Guaranteed by me/);
        await settle();
        expect(screen.getByLabelText('Guaranteed prize pool')).toHaveValue('100');
    });

    it('keeps both kinds of prize apart through a switch and a reload', async () => {
        const both: SavedDraftFields = { ...entryFunded, prizeCents: 50_000, prizeBasis: 'guaranteed' };
        const view = await openAt('basics', both);
        pick(/Listed on uSync/);
        await openStep(/Entry fee/);
        expect(screen.getByRole('radio', { name: /^Guaranteed/ })).toBeChecked();
        expect(screen.getByLabelText('Prize pool')).toHaveValue('500.00');
        await passSeconds(5);
        view.unmount();

        await openForm('?draft=draft-1');
        pick(/Hosted on uSync/);
        await openStep(/Entry fee/);
        expect(screen.getByRole('radio', { name: 'From entry fees' })).toBeChecked();
        await passSeconds(5);
        expect(savedDraft('draft-1')).toEqual(both);
    });
});

it('explains an amount that will not do beside it, and links Review to each field', async () => {
    await openAt('entry-fee', entryFunded);
    type('Entry fee per player', '0.50');
    expect(screen.getByLabelText('Entry fee per player')).toHaveAccessibleDescription(
        'Entry fees are $1.00 to $500.00 per player',
    );
    type('Entry fee per player', '5');
    type('2nd placement percent', '20');
    expect(screen.getByRole('group', { name: 'Payout structure' })).toHaveAccessibleDescription(
        'The percentages add up to 90%, not 100%',
    );
    type('Your cut of the entry fees (%)', '60');
    await next();
    expect(stepTitle()).toBe('Entry fee & prize');
    expect(screen.getByLabelText('Your cut of the entry fees (%)')).toHaveFocus();
    expect(saveBodies()).toEqual([{ entryFeeCents: 500, payoutStructure: [7000, 2000] }]);
    await review();
    await click('link', 'Your cut is a whole percent from 0 to 50');
    expect(screen.getByLabelText('Your cut of the entry fees (%)')).toHaveFocus();
});

it("shows nothing worked out from fees while the team size isn't picked", async () => {
    await openAt('entry-fee', { ...entryFunded, teamSize: undefined });
    expect(screen.queryByText(/paid in/)).not.toBeInTheDocument();
    await click('link', 'Pick a team size in Basics');
    expect(screen.getByLabelText('Team size')).toHaveFocus();
});
