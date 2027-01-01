import { GAMES } from 'data/games';
import { TEAM_SIZES } from '../hostShared';
import hostStyles from '../Host.module.css';
import { useEventFields } from './EventFieldsContext';
import { isAsked, MAX_NAME_LENGTH } from './eventForm';
import { SelectField, TextField } from './fields';
import { useChangeGame } from './gameFields';

// What an event is and when it ends, for posting one and for editing it later.

export const NameField = () => {
    const { form, edit } = useEventFields();
    return (
        <TextField
            field="name"
            label="Event name"
            value={form.name}
            onChange={(name) => edit({ name })}
            placeholder="e.g. Friday Night 4v4s"
            maxLength={MAX_NAME_LENGTH}
        />
    );
};

export const LinkField = () => {
    const { form, edit } = useEventFields();
    return (
        <TextField
            field="externalUrl"
            label="Link to your event"
            hint="Where players sign up or find out more."
            type="url"
            value={form.externalUrl}
            onChange={(externalUrl) => edit({ externalUrl })}
            placeholder="https://"
        />
    );
};

/** A LAN's game. A tournament's is fixed. */
export const LanGameField = () => {
    const { form } = useEventFields();
    const changeGame = useChangeGame();
    return (
        <SelectField
            field="game"
            label="Game"
            value={form.game}
            onChange={(game) => changeGame({ game })}
            placeholder="Choose a game"
            options={GAMES.map(({ bracketKey, name }) => ({ value: bracketKey, label: name }))}
        />
    );
};

export const TeamSizeField = () => {
    const { form, edit } = useEventFields();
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

export const TournamentLastDay = () => {
    const { form, edit } = useEventFields();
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
            {isAsked(form, 'endDate') && <LastDayField />}
        </>
    );
};

export const LastDayField = ({ hint }: { hint?: string }) => {
    const { form, edit } = useEventFields();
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
