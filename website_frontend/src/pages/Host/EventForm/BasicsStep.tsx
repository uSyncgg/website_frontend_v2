import { Link } from 'react-router';
import { GAMES } from 'data/games';
import { TOURNAMENT_GAME, TOURNAMENT_PAGE_PATH } from 'utils/hostEvents';
import { canHostBrackets } from 'utils/profiles';
import { longDateTime, longDay, startAt, timezoneLabel } from 'utils/zonedTime';
import hostStyles from '../Host.module.css';
import { AddressField } from './AddressField';
import { LanGameField, LastDayField, LinkField, NameField, TeamSizeField, TournamentLastDay } from './basicsFields';
import { BracketHostingOff } from './BracketHostingOff';
import { useEventFields } from './EventFieldsContext';
import { useEventForm } from './EventFormContext';
import { isAsked, isInPerson, pickedMatch, startTimezone } from './eventForm';
import type { DraftEventType, EventForm, EventHosting } from './eventForm';
import { ChoiceField } from './fields';
import type { Choice } from './fields';
import { useChangeGame } from './gameFields';
import { OnlineStart, VenueStart } from './StartFields';
import { SummaryRow } from './SummaryRow';
import { usePickForDraft } from './usePickForDraft';

export const BasicsStep = () => {
    const { form } = useEventFields();
    const pickMatch = usePickForDraft();
    const changeGame = useChangeGame();
    const isListed = form.hosting === 'listed';
    const isTournament = form.eventType === 'tournament';
    return (
        <>
            <HostingField />
            {isListed && <ClaimInstead />}
            <ChoiceField
                field="eventType"
                label="What kind of event is it?"
                value={form.eventType}
                onChange={(eventType) => changeGame({ eventType })}
                hint={
                    form.hasLostConvention && form.hosting === 'hosted' && !form.eventType
                        ? "uSync can't host a convention, so pick another type. You can still list it as one."
                        : undefined
                }
                choices={form.hosting === 'hosted' ? HOSTED_TYPES : [...HOSTED_TYPES, CONVENTION]}
            />
            <NameField />
            {isAsked(form, 'externalUrl') && <LinkField />}
            {isTournament && (
                <>
                    <div>
                        <span className={hostStyles.fieldLabel}>Game</span>
                        <p className={hostStyles.muted}>
                            {TOURNAMENT_GAME}. Only its tournaments can be posted for now.
                        </p>
                    </div>
                    <TeamSizeField />
                    <OnlineStart />
                    {isListed && <TournamentLastDay />}
                </>
            )}
            {form.eventType === 'lan' && (
                <>
                    <LanGameField />
                    <TeamSizeField />
                </>
            )}
            {isInPerson(form) && (
                <>
                    <AddressField onPick={pickMatch} />
                    <VenueStart />
                    {isAsked(form, 'endDate') && (
                        <LastDayField hint="If it only runs for a day, pick the start date again." />
                    )}
                </>
            )}
        </>
    );
};

export const BasicsSummary = () => {
    const { form, host } = useEventForm();
    const isTournament = form.eventType === 'tournament';
    const hosting = HOSTING_CHOICES.find(({ value }) => value === form.hosting);
    const type = [...HOSTED_TYPES, CONVENTION].find(({ value }) => value === form.eventType);
    return (
        <>
            <SummaryRow label="Posted by">{host.username}</SummaryRow>
            <SummaryRow label="Hosting">{hosting?.label}</SummaryRow>
            <SummaryRow label="Type">{type?.label}</SummaryRow>
            <SummaryRow label="Name">{form.name.trim()}</SummaryRow>
            {isAsked(form, 'externalUrl') && <SummaryRow label="Link">{form.externalUrl.trim()}</SummaryRow>}
            {isTournament && <SummaryRow label="Game">{TOURNAMENT_GAME}</SummaryRow>}
            {form.eventType === 'lan' && (
                <SummaryRow label="Game">{GAMES.find(({ bracketKey }) => bracketKey === form.game)?.name}</SummaryRow>
            )}
            {isAsked(form, 'teamSize') && <SummaryRow label="Team size">{form.teamSize}</SummaryRow>}
            {isInPerson(form) && (
                <>
                    <SummaryRow label="Address">{form.address.trim()}</SummaryRow>
                    <SummaryRow label="On the map">{mapText(form)}</SummaryRow>
                </>
            )}
            {isAsked(form, 'startsAt') && <SummaryRow label="Starts">{startText(form)}</SummaryRow>}
            {isAsked(form, 'endDate') && (
                <SummaryRow label="Last day">{form.lastDay && longDay(form.lastDay)}</SummaryRow>
            )}
        </>
    );
};

const mapText = (form: EventForm): string => {
    const match = pickedMatch(form);
    if (match) return match.exact === false ? `${match.address} (approximate)` : match.address;
    return [form.city.trim(), form.state].filter(Boolean).join(', ');
};

const startText = (form: EventForm): string => {
    const { startDate: date, startTime: time } = form;
    const timezone = startTimezone(form);
    if (!date || !time || !timezone) return '';
    return `${longDateTime(startAt({ date, time }, timezone), timezone)}, ${timezoneLabel(timezone)}`;
};

const HOSTED_TYPES: Choice<DraftEventType>[] = [
    { value: 'tournament', label: 'Tournament', description: 'Played online.' },
    { value: 'lan', label: 'LAN', description: 'Played in person.' },
];
const CONVENTION: Choice<DraftEventType> = {
    value: 'convention',
    label: 'Convention',
    description: 'In person, with more than one competition or none.',
};

const HOSTING_CHOICES: Choice<EventHosting>[] = [
    {
        value: 'hosted',
        label: 'Hosted on uSync',
        description: 'Players sign up here, and uSync runs the bracket and pays out prizes.',
    },
    {
        value: 'listed',
        label: 'Listed on uSync',
        description: 'You run it somewhere else, and uSync helps players find it.',
    },
];

const HostingField = () => {
    const { form, edit, host } = useEventForm();
    const canHost = canHostBrackets(host);
    const pickHosting = (hosting: EventHosting) => {
        if (hosting === 'hosted' && form.eventType === 'convention') {
            edit({ hosting, eventType: '', hasLostConvention: true });
        } else edit({ hosting });
    };
    return (
        <ChoiceField
            field="hosting"
            label="Will uSync host your event, or only list it?"
            value={form.hosting}
            onChange={pickHosting}
            choices={HOSTING_CHOICES.map((choice) => ({ ...choice, disabled: choice.value === 'hosted' && !canHost }))}
            hint={canHost ? undefined : <BracketHostingOff />}
        />
    );
};

const LISTINGS_PATHS: Record<DraftEventType, string> = {
    tournament: TOURNAMENT_PAGE_PATH,
    lan: '/lans',
    convention: '/other-lans',
    league: '/leagues',
};

const ClaimInstead = () => {
    const { form } = useEventFields();
    return (
        <p className={hostStyles.muted}>
            Already on uSync?{' '}
            <Link to={LISTINGS_PATHS[form.eventType || 'tournament']} className={hostStyles.externalLink}>
                Find it and claim it
            </Link>{' '}
            instead.
        </p>
    );
};
