import { useNavigate } from 'react-router';
import type { OwnListedEvent } from 'hooks/useOwnListedEvents';
import { manageEventUrl } from 'routes/routePaths';
import { createLanBracket, getLanBracketFormats } from 'services/lanBrackets';
import type { LanBracketSettings } from 'services/lanBrackets';
import { browserTimezone, localStartIn, longDateTime, startAt, timezoneLabel } from 'utils/zonedTime';
import type { LocalStart } from 'utils/zonedTime';
import { Modal } from './hostShared';
import { LanBracketForm } from './LanBracketForm';
import styles from './Host.module.css';

const CLASSES = {
    form: styles.stackedForm,
    label: styles.fieldLabel,
    checkbox: styles.checkRow,
    control: styles.input,
    button: styles.primaryBtn,
    error: styles.fieldError,
};

const BLANK: LocalStart = { date: '', time: '' };

/** For the owner of a listed LAN that sells team passes. Creating the bracket opens its manage page. */
export const CreateLanBracket = ({ lan, onClose }: { lan: OwnListedEvent; onClose: () => void }) => {
    const navigate = useNavigate();
    const timezone = lan.timezone ?? browserTimezone();
    const initialStart = lan.startsAt === null ? BLANK : localStartIn(lan.startsAt, timezone);
    // Only uSync staff can move the start of a LAN that has begun, and the bracket's start is the LAN's.
    const fixedStart = lan.startsAt !== null && lan.stage !== 'upcoming' && (
        <p className={styles.blurb}>
            Your LAN started {longDateTime(lan.startsAt, timezone)}, and its bracket keeps that start.
        </p>
    );

    const create = async (settings: LanBracketSettings) => {
        const { public_id: bracketId } = await createLanBracket(lan.id, settings);
        void navigate(manageEventUrl(bracketId));
    };
    // The inputs hold no seconds, so a start left alone is sent as it is: another one moves the LAN.
    const startsAt = (start: LocalStart) =>
        lan.startsAt !== null && start.date === initialStart.date && start.time === initialStart.time
            ? lan.startsAt
            : startAt(start, timezone);

    return (
        <Modal title={`Create the bracket for ${lan.name}`} onClose={onClose}>
            <p className={styles.blurb}>Its teams come from your paid team passes. You can add others by hand.</p>
            <LanBracketForm
                loadFormats={getLanBracketFormats}
                create={create}
                initialStart={initialStart}
                startsAt={startsAt}
                startHint={
                    <p className={styles.fieldHint}>
                        In {timezoneLabel(timezone)}. Your LAN starts when its bracket does, so changing this moves your
                        LAN too.
                    </p>
                }
                fixedStart={fixedStart || undefined}
                classes={CLASSES}
            />
        </Modal>
    );
};
