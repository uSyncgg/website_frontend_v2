import { fireEvent, screen, within } from '@testing-library/react';
import { clearWallet } from 'services/wallet';
import {
    conversionStart,
    convert,
    lanStart,
    lanToConvert,
    openConversion,
    openConvertAddress,
} from 'test/convertListingPage';
import { click, next, openStep, pick, setUpEventFormPage, stepLinks, stepTitle, type } from 'test/eventFormPage';
import {
    apiError,
    conversionsSent,
    failNext,
    haveConvertible,
    havePlayers,
    haveWallet,
    holdSaves,
    hostProfile,
    offline,
    playerProfile,
    publishRefused,
    savesSent,
    signInAs,
    walletTotal,
} from 'test/fakeEventApi';
import { listingToEdit } from 'test/ownListings';
import { passSeconds, settleAll } from 'test/settle';

jest.mock('services/apiClient', () => require('test/fakeEventApi'));
jest.mock('services/supabaseClient', () => require('test/fakeLogin'));

setUpEventFormPage();
// Every part of the site shares one copy of it.
beforeEach(() => clearWallet());

const CONVERT_PATH = '/events/cup/convert';
const NOT_CONVERTED = "Your event wasn't converted. Fix what's listed above, then try again.";
const accountMenuWallet = () => screen.getByRole('menuitem', { name: /^Wallet/ });

it('converts a tournament from the dashboard, with what the listing says, and lands on its manage page', async () => {
    haveWallet({ depositedCents: 150_000 });
    haveConvertible(listingToEdit(), conversionStart());
    const view = await openConvertAddress('/dashboard?tab=hosting');
    await click('link', 'Convert Friday Cup to Hosted');
    await settleAll();
    expect(view.address()).toBe('/host/listed/cup/convert');
    expect(
        within(stepLinks())
            .getAllByRole('link')
            .map(({ textContent }) => textContent),
    ).toEqual(['1 Format', '2 Details', '3 Event admins', '4 Entry fee & prize', '5 Review']);
    expect(screen.getByLabelText('Team size')).toHaveValue('4v4');
    expect(screen.getByLabelText('Which Call of Duty game')).toHaveValue('black_ops_7');
    expect(screen.getByLabelText('Game mode')).toHaveValue('hardpoint');
    expect(screen.getByLabelText('Matches are best of')).toHaveValue('5');
    expect(screen.getByRole('radio', { name: /Console only/ })).toBeChecked();
    type('Ruleset', 'cdl');
    await next();

    expect(stepTitle()).toBe('Details');
    expect(screen.queryByLabelText('Description')).toBeNull();
    await click('button', 'Twitter / X');
    await next();

    expect(stepTitle()).toBe('Event admins');
    havePlayers('Zyphr');
    type('Search players', 'zy');
    await passSeconds(1);
    fireEvent.click(screen.getByRole('button', { name: /Zyphr/ }));
    await next();

    expect(screen.getByLabelText('Entry fee per player')).toHaveValue('5.00');
    expect(screen.getByText(/Your listing says a \$1,000 prize pool, guaranteed\./)).toBeInTheDocument();
    pick(/Guaranteed by me/);
    type('Guaranteed prize pool', '1000');
    await next();
    await settleAll();

    expect(screen.getByText('Zyphr. Their invites go out when the event is converted.')).toBeInTheDocument();
    expect(screen.getByText(/Converting takes \$1,000\.00 from your uSync wallet/)).toBeInTheDocument();
    expect(accountMenuWallet()).toHaveTextContent('$1,500.00');
    expect(conversionsSent()).toEqual([]);
    await convert();

    expect(conversionsSent()).toEqual([
        {
            hostProfile: 'hostpub',
            teamSize: '4v4',
            gameTitle: 'black_ops_7',
            gameMode: 'hardpoint',
            ruleset: 'cdl',
            platform: 'console_only',
            restrictions: null,
            format: 'single_elim',
            bestOf: 5,
            finalBestOf: null,
            maxEntrants: 16,
            minEntrants: null,
            noShowMinutes: 10,
            signupForm: { playerFields: ['Discord', 'Twitter / X'], questions: [] },
            admins: ['zyphr'],
            entryFeeCents: 500,
            prizeFunding: 'guaranteed',
            guaranteeCents: 100_000,
            payoutStructure: [5000, 3000, 2000],
        },
    ]);
    expect(savesSent()).toEqual([]);
    expect(view.address()).toBe('/host/events/bracket-1');
    expect(accountMenuWallet()).toHaveTextContent('$500.00');
    expect(screen.queryByRole('dialog')).toBeNull();
});

it('converts a LAN, whose listing says little', async () => {
    const view = await openConversion({ listing: lanToConvert, start: { ...lanStart, teamSize: null } });
    expect(screen.getByLabelText('Team size')).toHaveValue('');
    expect(screen.getByLabelText('Matches are best of')).toHaveValue('3');
    expect(screen.queryByRole('group', { name: 'Platform' })).toBeNull();
    type('Team size', '2v2');
    await openStep(/Review/);
    expect(screen.queryByText(/Your listing says/)).toBeNull();
    await convert();

    expect(conversionsSent()).toEqual([
        {
            hostProfile: 'hostpub',
            teamSize: '2v2',
            gameTitle: null,
            gameMode: null,
            ruleset: null,
            restrictions: null,
            format: 'single_elim',
            bestOf: 3,
            finalBestOf: null,
            maxEntrants: 16,
            minEntrants: null,
            noShowMinutes: 10,
            signupForm: { playerFields: ['Discord'], questions: [] },
            admins: null,
            entryFeeCents: 0,
            prizeFunding: null,
            prize: null,
        },
    ]);
    expect(view.address()).toBe('/host/events/bracket-1');
});

it('hosts it with the host profile when the listing shows another', async () => {
    await openConversion({ start: conversionStart({ hostProfile: null, entryFeeCents: 0 }) }, 'review');
    await convert();
    expect(conversionsSent()[0].hostProfile).toBe('hostpub');
});

describe('Review', () => {
    it("says it can't be undone, and that teams register again", async () => {
        await openConversion({}, 'review');
        expect(screen.getByText("You can't undo this.")).toBeInTheDocument();
        expect(
            screen.getByText('Teams who signed up somewhere else have to register again on uSync.'),
        ).toBeInTheDocument();
    });

    it.each<[string, () => void, string | null]>([
        [
            'gone',
            () => pick(/^None/),
            "Your listing says a $1,000 prize pool, guaranteed. Once it's converted, the event has no prize money.",
        ],
        [
            'from the entry fees',
            () => pick(/From entry fees/),
            "Your listing says a $1,000 prize pool, guaranteed. Once it's converted, the prize comes from the entry fees, so it depends on how many enter.",
        ],
        [
            'another amount',
            () => {
                pick(/Guaranteed by me/);
                type('Guaranteed prize pool', '250');
            },
            "Your listing says a $1,000 prize pool, guaranteed. Once it's converted, it's $250, guaranteed by you.",
        ],
        [
            'the same',
            () => {
                pick(/Guaranteed by me/);
                type('Guaranteed prize pool', '1000');
            },
            null,
        ],
    ])('compares the prize with the advertised one: %s', async (_case, setPrize, warning) => {
        await openConversion({}, 'entry-fee');
        setPrize();
        await openStep(/Review/);
        const warnings = screen.queryAllByText(/Your listing says/).map(({ textContent }) => textContent);
        expect(warnings).toEqual(warning ? [warning] : []);
    });
});

describe('leaving', () => {
    it('asks first once something is filled in, but not between steps', async () => {
        const view = await openConversion();
        type('Team size', '2v2');
        await next();
        expect(screen.queryByRole('dialog')).toBeNull();
        await click('link', 'LANs');
        expect(screen.getByRole('dialog', { name: 'Leave without saving?' })).toBeInTheDocument();
        await click('button', 'Keep editing');
        await openStep(/Format/);
        expect(screen.getByLabelText('Team size')).toHaveValue('2v2');

        await click('link', 'LANs');
        await click('button', 'Leave without saving');
        expect(view.address()).toBe('/lans');
        expect(conversionsSent()).toEqual([]);
    });

    it("doesn't ask when nothing was filled in", async () => {
        const view = await openConversion();
        await click('link', 'LANs');
        expect(view.address()).toBe('/lans');
    });
});

it("keeps a size the listing has that hosts can't pick", async () => {
    await openConversion({ start: conversionStart({ teamSize: '8v8' }) });
    expect(screen.getByLabelText('Team size')).toHaveDisplayValue('8v8');
});

describe('fee bullets, which players see instead of the entry fee and prize', () => {
    const feeDetails = ['Team Fee: $100', '1st place: $1,000'];
    const withBullets = {
        listing: listingToEdit({ feeDetails }),
        start: conversionStart({ prizeCents: null, prizeBasis: null }),
    };
    const bullets = () =>
        within(screen.getByRole('list', { name: /^Your listing says/ }))
            .getAllByRole('listitem')
            .map(({ textContent }) => textContent);

    it('are there to go by when setting the prize', async () => {
        await openConversion(withBullets, 'entry-fee');
        expect(screen.getByText("Your listing says this. It isn't carried over, so set it again here:")).toBeVisible();
        expect(bullets()).toEqual(feeDetails);
    });

    it('go when the event converts, any prize in them included, which Review says', async () => {
        await openConversion(withBullets, 'review');
        expect(
            screen.getByText(
                "Your listing says this. Once it's converted, players no longer see it, and a prize it promises isn't kept:",
            ),
        ).toBeVisible();
        expect(bullets()).toEqual(feeDetails);
    });

    it("aren't mentioned for a listing without any", async () => {
        await openConversion({}, 'review');
        expect(screen.queryByText(/Your listing says this/)).toBeNull();
    });
});

describe('problems', () => {
    it('links each one the API finds to its field, and drops it once that changes', async () => {
        havePlayers('Zyphr');
        await openConversion({ start: conversionStart({ entryFeeCents: 0, gameMode: null }) }, 'admins');
        type('Search players', 'zy');
        await passSeconds(1);
        fireEvent.click(screen.getByRole('button', { name: /Zyphr/ }));
        await openStep(/Review/);
        failNext(
            'post',
            CONVERT_PATH,
            publishRefused(
                { field: 'gameMode', message: 'Pick a game mode this game offers.' },
                { field: 'admins.zyphr', message: 'Player not found.' },
                { field: 'hostProfile', message: 'Pick a host profile.' },
            ),
        );
        await convert();

        expect(screen.getByRole('alert')).toHaveTextContent(NOT_CONVERTED);
        expect(screen.getByText('Pick a host profile.')).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Zyphr: Player not found.' })).toHaveAttribute(
            'href',
            '/host/listed/cup/convert?step=admins#admins',
        );
        expect(within(stepLinks()).getByRole('link', { name: /Format \(unfinished\)/ })).toBeInTheDocument();
        await click('link', 'Pick a game mode this game offers.');
        expect(screen.getByLabelText('Game mode')).toHaveFocus();
        expect(screen.getByLabelText('Game mode')).toHaveAccessibleDescription('Pick a game mode this game offers.');
        type('Game mode', 'hardpoint');
        expect(within(stepLinks()).queryByRole('link', { name: /Format \(unfinished\)/ })).toBeNull();
        await openStep(/Event admins/);
        expect(screen.getByRole('button', { name: /Don't invite Zyphr/ })).toBeInTheDocument();
    });

    it('sends nothing until the host picks free or paid, as the API would take it as free', async () => {
        await openConversion({ start: conversionStart({ entryFeeCents: null }) }, 'review');
        await convert();
        expect(conversionsSent()).toEqual([]);
        expect(screen.getByRole('alert')).toHaveTextContent(NOT_CONVERTED);

        await click('link', "Add the entry fee per player, or pick Free if it's free.");
        expect(screen.getByRole('radio', { name: 'Free' })).toHaveFocus();
        pick(/Free/);
        await openStep(/Review/);
        await convert();
        expect(conversionsSent()).toHaveLength(1);
    });

    it("stays on a step with a value that can't be used", async () => {
        await openConversion();
        type('Max teams', '1');
        await next();
        expect(stepTitle()).toBe('Format');
        expect(screen.getByLabelText('Max teams')).toHaveFocus();
        expect(screen.getByLabelText('Max teams')).toHaveAccessibleDescription(
            'Enter a whole number from 2 to 1,024, or tick "No cap".',
        );
    });

    it("says it can't tell when there's no answer", async () => {
        await openConversion({}, 'review');
        failNext('post', CONVERT_PATH, offline);
        await convert();
        expect(screen.getByRole('alert')).toHaveTextContent("we can't tell if your event was converted");
        expect(screen.getByRole('button', { name: 'Convert to Hosted' })).toBeEnabled();
    });

    it('says why when the event changed meanwhile', async () => {
        const reason = "This event has started, so it can't be converted to hosted.";
        await openConversion({}, 'review');
        failNext('post', CONVERT_PATH, apiError(409, reason));
        await convert();
        expect(screen.getByRole('alert')).toHaveTextContent(reason);
        await openStep(/Format/);
        expect(screen.getByLabelText('Matches are best of')).toHaveValue('5');
    });
});

describe('the wallet', () => {
    const guarantee = async (dollars: string) => {
        await openConversion({}, 'entry-fee');
        pick(/Guaranteed by me/);
        type('Guaranteed prize pool', dollars);
        await openStep(/Review/);
        await settleAll();
    };

    it('is short: says so, keeps the answers, and takes funds added in another tab', async () => {
        haveWallet({ depositedCents: 4000 });
        await guarantee('100');
        expect(screen.getByText(/That's \$60\.00 short of your guaranteed prize/)).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Add funds in a new tab' })).toHaveAttribute('target', '_blank');
        await convert();
        expect(screen.getByRole('alert')).toHaveTextContent("your wallet doesn't have enough");
        expect(screen.getByText('$100.00, guaranteed by you')).toBeInTheDocument();

        haveWallet({ depositedCents: 12_000 });
        fireEvent.focus(window);
        await settleAll();
        expect(screen.queryByText(/short of your guaranteed prize/)).toBeNull();
        await convert();
        expect(walletTotal()).toBe(2000);
        expect(conversionsSent()).toHaveLength(2);
    });

    it('is frozen: says so, and converting is refused with the reason', async () => {
        haveWallet({ depositedCents: 50_000, frozen: true });
        await guarantee('100');
        expect(screen.getByText(/It's frozen after a disputed deposit/)).toBeInTheDocument();
        await convert();
        expect(screen.getByRole('alert')).toHaveTextContent('Your wallet is frozen after a disputed deposit');
        expect(screen.getByText('$100.00, guaranteed by you')).toBeInTheDocument();
    });
});

it('converts once when pressed twice', async () => {
    const view = await openConversion({}, 'review');
    const release = holdSaves();
    const button = screen.getByRole('button', { name: 'Convert to Hosted' });
    fireEvent.click(button);
    fireEvent.click(button);
    await settleAll();
    expect(screen.getByRole('button', { name: 'Converting…' })).toBeDisabled();
    release();
    await settleAll();
    expect(conversionsSent()).toHaveLength(1);
    expect(view.address()).toBe('/host/events/bracket-1');
});

it("isn't converted by the second click of a double click on Next", async () => {
    await openConversion({}, 'review');
    fireEvent.click(screen.getByRole('button', { name: 'Convert to Hosted' }), { detail: 2 });
    await settleAll();
    expect(conversionsSent()).toEqual([]);
});

describe("an event that can't be converted", () => {
    it('says why instead of showing the form', async () => {
        const reason = "LANs with passes on uSync can't be converted to hosted yet.";
        failNext('get', '/events/cup/conversion', apiError(409, reason));
        await openConversion();
        expect(screen.getByRole('alert')).toHaveTextContent(`This event can't be converted${reason}`);
        expect(screen.queryByRole('navigation', { name: 'Steps' })).toBeNull();
    });

    it("isn't here for anyone else", async () => {
        await openConvertAddress('/host/listed/other/convert');
        expect(screen.getByRole('heading', { name: "This event isn't here" })).toBeInTheDocument();
    });

    it("can be loaded again when it couldn't be", async () => {
        failNext('get', '/events/cup/conversion', offline);
        await openConversion();
        await click('button', 'Try again');
        await settleAll();
        expect(stepTitle()).toBe('Format');
    });
});

describe('the host', () => {
    it('is told how to turn on bracket hosting', async () => {
        signInAs({ profiles: [{ ...hostProfile, bracket_hosting: false }] });
        await openConversion();
        expect(screen.getByRole('alert')).toHaveTextContent('Bracket hosting is off for your host profile.');
        expect(screen.getByRole('link', { name: 'Turn on bracket hosting' })).toHaveAttribute(
            'href',
            '/settings/profile/host',
        );
        expect(screen.queryByRole('navigation', { name: 'Steps' })).toBeNull();
    });

    it('needs a host profile', async () => {
        signInAs({ profiles: [playerProfile] });
        await openConversion();
        expect(screen.getByRole('link', { name: 'Add a host profile' })).toHaveAttribute(
            'href',
            '/settings/profile/add/host',
        );
    });
});
