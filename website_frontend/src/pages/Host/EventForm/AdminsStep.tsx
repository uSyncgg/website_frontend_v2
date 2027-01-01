import { PlayerPicker } from 'components/Teams/TeamParts';
import styles from './EventForm.module.css';
import { useEventFields } from './EventFieldsContext';
import { useEventSteps } from './EventStepsContext';
import { MAX_EVENT_ADMINS } from './eventForm';
import { FailedNotice } from './FailedNotice';
import { FieldGroup } from './fields';
import { SummaryRow } from './SummaryRow';
import type { EventAdmin } from './useEventAdmins';

/** Who helps the host run the event. Nobody is invited until the last step. */
export const AdminsStep = () => {
    const { edit } = useEventFields();
    const { admins, finishWords } = useEventSteps();
    const changeAdmins = (players: EventAdmin[]) => {
        // Only one the host just picked is new, and its name is known.
        admins.remember(players.filter((player) => !admins.players.includes(player)));
        edit({ admins: players.map(({ public_id }) => public_id) });
    };
    return (
        <FieldGroup
            field="admins"
            label="Event admins (optional)"
            hint={`Pick up to ${MAX_EVENT_ADMINS} players to help run this event. They get an invite in their notifications when you ${finishWords.verb} it, and once they accept they can manage it like you can.`}
        >
            <label className={styles.srOnly} htmlFor="event-admin-search">
                Search players
            </label>
            <PlayerPicker
                id="event-admin-search"
                selected={admins.players}
                onChange={changeAdmins}
                max={MAX_EVENT_ADMINS}
            />
            {admins.hasFailed && (
                <FailedNotice onTryAgain={admins.lookUpAgain}>
                    We couldn't load the name of everyone you picked.
                </FailedNotice>
            )}
        </FieldGroup>
    );
};

export const AdminsSummary = () => {
    const { admins, finishWords } = useEventSteps();
    const names = admins.players.map(({ username }) => username).join(', ');
    return (
        <SummaryRow label="Event admins">
            {names ? `${names}. Their invites go out when the event is ${finishWords.past}.` : 'None'}
        </SummaryRow>
    );
};
