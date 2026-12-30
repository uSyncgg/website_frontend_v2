import { useState } from 'react';
import { Link } from 'react-router';
import { GAMES } from 'data/games';
import { TOURNAMENT_GAME, TOURNAMENT_PAGE_PATH } from 'utils/hostEvents';
import { canHostBrackets } from 'utils/profiles';
import { longDateTime, longDay, startAt, timezoneLabel } from 'utils/zonedTime';
import { TEAM_SIZES } from '../hostShared';
import hostStyles from '../Host.module.css';
import { AddressField } from './AddressField';
import { BracketHostingOff } from './BracketHostingOff';
import { useEventForm } from './EventFormContext';
import { isInPerson, MAX_NAME_LENGTH, pickedMatch, startTimezone } from './eventForm';
import type { DraftEventType, EventForm, EventHosting } from './eventForm';
import { ChoiceField, SelectField, TextField } from './fields';
import type { Choice } from './fields';
import { useChangeGame } from './gameFields';
import { OnlineStart, VenueStart } from './StartFields';
import { SummaryRow } from './SummaryRow';

export const BasicsStep = () => {
    const { form, edit } = useEventForm();
    const changeGame = useChangeGame();
    const [hasLostConvention, setHasLostConvention] = useState(false);
    const isListed = form.hosting === 'listed';
    const isTournament = form.eventType === 'tournament';
    return (
        <>
            <HostingField onConventionLost={() => setHasLostConvention(true)} />
            {isListed && <ClaimInstead />}
            <ChoiceField
                field="eventType"
                label="What kind of event is it?"
                value={form.eventType}
                onChange={(eventType) => changeGame({ eventType })}
                hint={
                    hasLostConvention && form.hosting === 'hosted' && !form.eventType
                        ? "uSync can't host a convention, so pick another type. You can still list it as one."
                        : undefined
                }
                choices={form.hosting === 'hosted' ? HOSTED_TYPES : [...HOSTED_TYPES, CONVENTION]}
            />
            <TextField
                field="name"
                label="Event name"
                value={form.name}
                onChange={(name) => edit({ name })}
                placeholder="e.g. Friday Night 4v4s"
                maxLength={MAX_NAME_LENGTH}
            />
            {isListed && (
                <TextField
                    field="externalUrl"
                    label="Link to your event"
                    hint="Where players sign up or find out more."
                    type="url"
                    value={form.externalUrl}
                    onChange={(externalUrl) => edit({ externalUrl })}
                    placeholder="https://"
                />
            )}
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
                    <SelectField
                        field="game"
                        label="Game"
                        value={form.game}
                        onChange={(game) => changeGame({ game })}
                        placeholder="Choose a game"
                        options={GAMES.map(({ bracketKey, name }) => ({ value: bracketKey, label: name }))}
                    />
                    <TeamSizeField />
                </>
            )}
            {isInPerson(form) && (
                <>
                    <AddressField />
                    <VenueStart />
                    {isListed && <LastDayField hint="If it only runs for a day, pick the start date again." />}
                </>
            )}
        </>
    );
};

export const BasicsSummary = () => {
    const { form, host } = useEventForm();
    const isListed = form.hosting === 'listed';
    const isTournament = form.eventType === 'tournament';
    const hosting = HOSTING_CHOICES.find(({ value }) => value === form.hosting);
    const type = [...HOSTED_TYPES, CONVENTION].find(({ value }) => value === form.eventType);
    return (
        <>
            <SummaryRow label="Posted by">{host.username}</SummaryRow>
            <SummaryRow label="Hosting">{hosting?.label}</SummaryRow>
            <SummaryRow label="Type">{type?.label}</SummaryRow>
            <SummaryRow label="Name">{form.name.trim()}</SummaryRow>
            {isListed && <SummaryRow label="Link">{form.externalUrl.trim()}</SummaryRow>}
            {isTournament && <SummaryRow label="Game">{TOURNAMENT_GAME}</SummaryRow>}
            {form.eventType === 'lan' && (
                <SummaryRow label="Game">{GAMES.find(({ bracketKey }) => bracketKey === form.game)?.name}</SummaryRow>
            )}
            {(isTournament || form.eventType === 'lan') && <SummaryRow label="Team size">{form.teamSize}</SummaryRow>}
            {isInPerson(form) && (
                <>
                    <SummaryRow label="Address">{form.address.trim()}</SummaryRow>
                    <SummaryRow label="On the map">{mapText(form)}</SummaryRow>
                </>
            )}
            {(isTournament || isInPerson(form)) && <SummaryRow label="Starts">{startText(form)}</SummaryRow>}
            {isListed && (isInPerson(form) || (isTournament && form.runsSeveralDays)) && (
                <SummaryRow label="Last day">{form.lastDay && longDay(form.lastDay)}</SummaryRow>
            )}
        </>
    );
};

const mapText = (form: EventForm): string => {
    const match = pickedMatch(form);
    if (match) return match.exact ? match.address : `${match.address} (approximate)`;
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

const HostingField = ({ onConventionLost }: { onConventionLost: () => void }) => {
    const { form, edit, host } = useEventForm();
    const canHost = canHostBrackets(host);
    const pickHosting = (hosting: EventHosting) => {
        if (hosting === 'hosted' && form.eventType === 'convention') {
            onConventionLost();
            edit({ hosting, eventType: '' });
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
    const { form } = useEventForm();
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

const TeamSizeField = () => {
    const { form, edit } = useEventForm();
    return (
        <SelectField
            field="teamSize"
            label="Team size"
            value={form.teamSize}
            onChange={(teamSize) => edit({ teamSize })}
            placeholder="Choose a team size"
            options={TEAM_SIZES.map((size) => ({ value: size, label: size }))}
        />
    );
};

const TournamentLastDay = () => {
    const { form, edit } = useEventForm();
    return (
        <>
            <label className={hostStyles.checkRow}>
                <input
                    type="checkbox"
                    checked={form.runsSeveralDays}
                    onChange={(event) => edit({ runsSeveralDays: event.target.checked })}
                />
                Does it run more than one day?
            </label>
            {form.runsSeveralDays && <LastDayField />}
        </>
    );
};

const LastDayField = ({ hint }: { hint?: string }) => {
    const { form, edit } = useEventForm();
    return (
        <TextField
            field="endDate"
            label="Last day"
            type="date"
            hint={hint}
            value={form.lastDay}
            onChange={(lastDay) => edit({ lastDay })}
        />
    );
};
