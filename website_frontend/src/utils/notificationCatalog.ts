import { bracketUrl, eventIssueQueueUrl, manageEventUrl, matchUrl, teamUrl, walletUrl } from 'routes/routePaths';
import type { ApiSchema } from 'types/api';
import { formatMoney } from './moneyFormat';
import { ordinal } from './placement';
import { browserTimezone, dayAndTime } from './zonedTime';

type NotificationType = ApiSchema<'NotificationOut'>['type'];
type NotificationData = ApiSchema<'NotificationData'>;
type Field = keyof NotificationData;
type DataWith<Needed extends Field> = NotificationData & {
    [Name in Needed]-?: NonNullable<NotificationData[Name]>;
};

type Button = { to: string; action: string } | { to: null; action: null };
type NotificationText = { text: string } & Button;

const NO_BUTTON: Button = { to: null, action: null };
const GENERIC: NotificationText = { text: 'You have a new notification.', ...NO_BUTTON };

const isData = (data: unknown): data is NotificationData =>
    typeof data === 'object' && data !== null && !Array.isArray(data);

const hasFields = <Needed extends Field>(data: NotificationData, needed: Needed[]): data is DataWith<Needed> =>
    needed.every((name) => data[name] != null);

/**
 * One type's entry. A field that isn't in `needed` can be missing, so `write` has to say something without it:
 * TypeScript doesn't stop a template from printing "undefined".
 */
const entry =
    <Needed extends Field>(needed: Needed[], write: (data: DataWith<Needed>) => NotificationText) =>
    (data: unknown): NotificationText => {
        if (!isData(data)) throw new Error('its data is not an object');
        if (!hasFields(data, needed)) {
            throw new Error(`it is missing ${needed.filter((name) => data[name] == null).join(', ')}`);
        }
        return write(data);
    };

const viewTeam = (teamId: string): Button => ({ to: teamUrl(teamId), action: 'View team' });
const goToEvent = (eventId: string): Button => ({ to: bracketUrl(eventId), action: 'Go to event' });
const pickPlayers = (eventId: string): Button => ({ to: bracketUrl(eventId), action: 'Pick players' });
const goToEventPage = (path: string): Button => ({ to: path, action: 'Go to event' });
// A platform or League Parent isn't an event.
const goToListing = (path: string): Button => ({ to: path, action: 'Go to listing' });
const manageEvent = (eventId: string): Button => ({ to: manageEventUrl(eventId), action: 'Go to event' });
// A listed event without a bracket is named by its own id, and no page is under that id.
const isBracketId = (eventId: string) => eventId.startsWith('evt-');
const goToMatch = ({ event_id, match_id }: DataWith<'event_id'>): Button => ({
    to: match_id ? matchUrl(event_id, match_id) : bracketUrl(event_id),
    action: 'Go to match',
});
const VIEW_WALLET: Button = { to: walletUrl(), action: 'View wallet' };

// The wording carries the direction ("added" / "removed", "taken from"), so the amount is always
// shown without a sign.
const amountText = ({ amount_cents }: NotificationData) => formatMoney(Math.abs(amount_cents ?? 0));

const CATALOG: Record<NotificationType, (data: unknown) => NotificationText> = {
    team_joined: entry(['team_id', 'team_name', 'who'], (data) => ({
        text: `${data.who} joined ${data.team_name}.`,
        ...viewTeam(data.team_id),
    })),
    team_signed_up: entry(['event_id', 'event_name', 'team_name'], (data) => ({
        text: `${data.team_name} has a full roster for ${data.event_name}.`,
        ...goToEvent(data.event_id),
    })),
    team_pending: entry(['event_id', 'event_name', 'team_name', 'have', 'need'], (data) => ({
        text: `${data.team_name} lost a player in ${data.event_name} (${data.have} of ${data.need}). Pick another before the bracket is published or it'll be dropped.`,
        ...pickPlayers(data.event_id),
    })),
    entry_dropped: entry(['event_id', 'event_name', 'team_name'], (data) => ({
        text: `${data.team_name} was dropped from ${data.event_name}: it was still short of players when the bracket was published.`,
        ...goToEvent(data.event_id),
    })),
    sign_ups_closed: entry(['event_id', 'event_name'], (data) => {
        const seeding = `Registration for ${data.event_name} has closed and the bracket is being seeded.`;
        // team_name is only sent to the owner and captains of an entry still short of players.
        return data.team_name
            ? {
                  text: `${seeding} ${data.team_name} still needs players to be seeded.`,
                  ...pickPlayers(data.event_id),
              }
            : { text: seeding, ...goToEvent(data.event_id) };
    }),
    event_delayed: entry(['event_id', 'event_name', 'starts_at'], (data) => {
        const when = new Date(data.starts_at).toLocaleString('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
        });
        return {
            text: `${data.event_name} now starts ${when}${data.reason ? ` - ${data.reason}` : ''}.`,
            ...goToEvent(data.event_id),
        };
    }),
    event_moved: entry(['event_id', 'event_name', 'starts_at'], (data) => {
        const place = data.location
            ? `${data.event_name} is now in ${data.location}.`
            : `The location of ${data.event_name} has changed.`;
        // The time is shown with its timezone's name, so the reader's own is right too.
        const { day, time } = dayAndTime(data.starts_at, data.timezone ?? browserTimezone());
        return { text: `${place} It starts ${day}, ${time}.`, ...goToEvent(data.event_id) };
    }),
    match_ready: entry(['event_id', 'event_name'], (data) => ({
        text: `You have a match in ${data.event_name}${data.opponent ? ` vs ${data.opponent}` : ''}.`,
        ...goToMatch(data),
    })),
    opponent_reported: entry(['event_id', 'event_name', 'opponent'], (data) => ({
        text: `${data.opponent} reported a score in ${data.event_name}. Report yours to confirm it.`,
        ...goToMatch(data),
    })),
    score_disputed: entry(['event_id', 'event_name', 'opponent'], (data) => ({
        text: `Your match result vs ${data.opponent} in ${data.event_name} is disputed. The host or an event admin will decide.`,
        ...goToMatch(data),
    })),
    no_show_reported: entry(['event_id', 'event_name', 'opponent'], (data) => ({
        text: `${data.opponent} reported you as a no-show in ${data.event_name}. The host or an event admin will review it.`,
        ...goToMatch(data),
    })),
    issue_opened: entry(['event_id', 'event_name', 'label'], (data) => ({
        text: `${data.label} in ${data.event_name}${data.summary ? `: ${data.summary}` : ''}`,
        to: eventIssueQueueUrl(data.event_id),
        action: 'Go to queue',
    })),
    admin_joined: entry(['event_id', 'event_name', 'player'], (data) => ({
        text: `${data.player} is now an event admin for ${data.event_name}.`,
        ...manageEvent(data.event_id),
    })),
    team_ownership: entry(['team_id', 'team_name'], (data) => ({
        text: `You now own ${data.team_name}: its previous owner left uSync.`,
        ...viewTeam(data.team_id),
    })),
    prize_paid: entry(['event_name'], (data) => ({
        text: `You won ${amountText(data)} in ${data.event_name}${data.placement ? ` (${ordinal(data.placement)})` : ''}. It's in your Earnings.`,
        ...VIEW_WALLET,
    })),
    host_payout: entry(['event_name'], (data) => ({
        text: `${data.event_name} paid out. Your ${amountText(data)} is in your Earnings.`,
        ...VIEW_WALLET,
    })),
    auto_pay_requested: entry(['event_name', 'team_name'], (data) => ({
        text: `${data.from || 'Your team captain'} wants to register ${data.team_name} for ${data.event_name} (${amountText(data)} entry fee each). Turn on Auto-Pay so they can take your fee.`,
        to: walletUrl(),
        action: 'Turn on Auto-Pay',
    })),
    entry_fee_paid: entry(['event_id', 'event_name', 'team_name'], (data) => ({
        text: `${amountText(data)} was taken from your wallet for ${data.team_name}'s entry in ${data.event_name}.`,
        ...goToEvent(data.event_id),
    })),
    entry_refunded: entry(['event_name'], (data) => ({
        text: `Your ${amountText(data)} entry fee for ${data.event_name} was refunded to your wallet.`,
        ...VIEW_WALLET,
    })),
    event_cancelled: entry(['event_id', 'event_name'], (data) => {
        // A listed event's entry fees weren't taken on uSync.
        const listed = `${data.event_name} was cancelled.`;
        if (data.event_path) return { text: listed, ...goToEventPage(data.event_path) };
        if (!isBracketId(data.event_id)) return { text: listed, ...NO_BUTTON };
        return {
            text: `${data.event_name} was cancelled${data.reason === 'min_entrants' ? ': too few entrants' : ''}. Any entry fees were refunded to wallets.`,
            ...goToEvent(data.event_id),
        };
    }),
    staff_changed_event: entry(['event_id', 'summary'], (data) => {
        if (data.event_path) return { text: data.summary, ...goToEventPage(data.event_path) };
        return { text: data.summary, ...(isBracketId(data.event_id) ? manageEvent(data.event_id) : NO_BUTTON) };
    }),
    // Its page is gone, so there's nowhere to go.
    event_deleted: entry(['event_name'], (data) => ({
        text: `${data.event_name} was deleted by uSync.`,
        ...NO_BUTTON,
    })),
    event_claim_approved: entry(['event_name', 'event_path'], (data) => ({
        text: `uSync staff approved your claim. You now own ${data.event_name}.${data.contact_to_change ? ' Contact uSync to change its details.' : ''}`,
        ...goToListing(data.event_path),
    })),
    event_claim_rejected: entry(['event_name', 'reason'], (data) => ({
        text: `uSync staff didn't approve your claim for ${data.event_name}: ${data.reason}`,
        // Missing once uSync hosts the event, or it was deleted.
        ...(data.event_path ? goToListing(data.event_path) : NO_BUTTON),
    })),
    event_claim_undone: entry(['event_name', 'event_path', 'reason'], (data) => ({
        // Only for divisions an earlier undo left with the host.
        text: data.divisions
            ? `uSync staff took back ${data.divisions}, which you got with your claim for ${data.event_name}: ${data.reason}`
            : `uSync staff undid the approval of your claim, so you don't own ${data.event_name} any more: ${data.reason}`,
        ...goToListing(data.event_path),
    })),
    wallet_deposit: entry([], (data) => ({
        text: `${amountText(data)} was added to your wallet.`,
        ...VIEW_WALLET,
    })),
    wallet_frozen: entry([], () => ({
        text: 'A deposit was charged back by your bank, so your wallet is frozen until it is back to $0 or more.',
        ...VIEW_WALLET,
    })),
    wallet_adjusted: entry(['amount_cents'], (data) => {
        const [changed, direction] = data.amount_cents >= 0 ? ['added', 'to'] : ['removed', 'from'];
        return {
            text: `uSync ${changed} ${amountText(data)} ${direction} your wallet${data.reason ? `: ${data.reason}` : '.'}`,
            ...VIEW_WALLET,
        };
    }),
    deposit_refunded: entry([], (data) => ({
        text: `${amountText(data)} was refunded to your card from your wallet.`,
        ...VIEW_WALLET,
    })),
    withdrawal_requested: entry([], (data) => ({
        text: `Your ${amountText(data)} withdrawal is pending. It should arrive in 3 - 5 business days.`,
        ...VIEW_WALLET,
    })),
    withdrawal_completed: entry([], (data) => ({
        text: `Your ${amountText(data)} withdrawal was sent.`,
        ...VIEW_WALLET,
    })),
    withdrawal_returned: entry([], (data) => ({
        text: `Your ${amountText(data)} withdrawal was returned to your Earnings${data.reason ? `: ${data.reason}` : '.'}`,
        ...VIEW_WALLET,
    })),
};

const isListed = (type: string): type is NotificationType => Object.prototype.hasOwnProperty.call(CATALOG, type);

/**
 * What a notification says, where its button goes and what the button says. Never throws: the bell is outside the
 * error boundary, so that would take down every page. `data` is unknown because the API doesn't check live rows, and
 * a tab left open during a deploy can get a type it doesn't know.
 */
export const notificationText = ({ type, data }: { type: string; data: unknown }): NotificationText => {
    if (!isListed(type)) return GENERIC;
    try {
        return CATALOG[type](data);
    } catch (error) {
        console.error(`Can't show the ${type} notification:`, error);
        return GENERIC;
    }
};
