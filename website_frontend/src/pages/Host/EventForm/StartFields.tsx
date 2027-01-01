import { useState } from 'react';
import type { ReactNode } from 'react';
import { clockTime, localStartIn, startAt, timezoneLabel, timezoneName } from 'utils/zonedTime';
import hostStyles from '../Host.module.css';
import { useEventFields } from './EventFieldsContext';
import { startTimezone } from './eventForm';
import type { EventForm } from './eventForm';
import { useFieldProblem } from './fields';
import { TimezoneField } from './TimezoneField';

/** When an online event starts, in the host's own timezone. They only pick it if the API refuses their browser's. */
export const OnlineStart = () => {
    const { form, edit, problems } = useEventFields();
    // Stays once they've picked one, so they can still change it.
    const [isOffered, setIsOffered] = useState(false);
    if (problems.timezone && !isOffered) setIsOffered(true);
    const fieldProblem = useFieldProblem('startsAt', ...(isOffered ? [] : ['timezone' as const]));
    const timezone = startTimezone(form);
    return (
        <>
            <StartInputs {...fieldProblem} hint={`In ${timezoneLabel(timezone)}`} />
            {isOffered && (
                <TimezoneField value={timezone} onChange={(picked) => edit({ timezone: picked })} others={['UTC']} />
            )}
        </>
    );
};

/** When a LAN or convention starts, as the clocks there show it. It needs an AddressField, which gives the timezone. */
export const VenueStart = () => {
    const { form } = useEventFields();
    const fieldProblem = useFieldProblem('startsAt');
    const timezone = startTimezone(form);
    return (
        <div>
            <StartInputs {...fieldProblem} isLocked={!timezone} hint={venueHint(form, timezone)} />
            <KeptStartTime />
        </div>
    );
};

/**
 * Says so when a new address is in another timezone, as the start keeps its local time. It compares with the
 * timezone it was first shown with, so it has to be on the page before the address changes.
 */
export const KeptStartTime = () => {
    const { form } = useEventFields();
    const keptTime = useKeptTime(form);
    return (
        <p className={hostStyles.preWrap} role="status">
            {keptTime}
        </p>
    );
};

const venueHint = (form: EventForm, timezone: string): string => {
    if (timezone) return `The local time at the venue, in ${timezoneLabel(timezone)}`;
    const isEntered = form.startDate || form.startTime;
    return `Add the address first, so we know the venue's timezone.${isEntered ? " Your start isn't saved until then." : ''}`;
};

type Shown = { timezone: string; time: string; note: string };

/** What to tell the host once the venue's timezone changes under a start time they entered. */
const useKeptTime = (form: EventForm): string => {
    const timezone = startTimezone(form);
    const time = form.startTime;
    const [shown, setShown] = useState<Shown>({ timezone, time, note: '' });
    if (timezone !== shown.timezone) {
        setShown({ timezone, time, note: keptTimeNote(form, shown) });
    } else if (time !== shown.time) {
        setShown({ ...shown, time, note: '' });
    }
    return shown.note;
};

const keptTimeNote = (form: EventForm, before: Pick<Shown, 'timezone' | 'time'>): string => {
    const timezone = startTimezone(form);
    const name = timezoneName(timezone);
    if (!before.timezone || !before.time || !form.startTime || name === timezoneName(before.timezone)) return '';
    // On the day the clocks go forward, a time can be skipped in one timezone and not in the other.
    const time = form.startDate
        ? localStartIn(startAt({ date: form.startDate, time: form.startTime }, timezone), timezone).time
        : form.startTime;
    const where = name.replace(/ Time$/, ' time');
    return time === before.time
        ? `Still ${clockTime(time)}, now ${where}`
        : `Now ${clockTime(time)}, ${where}: the clocks there skip ${clockTime(before.time)} that day`;
};

type StartInputsProps = ReturnType<typeof useFieldProblem> & { hint: ReactNode; isLocked?: boolean };

const StartInputs = ({ controlProps, problem, hint, isLocked = false }: StartInputsProps) => {
    const { form, edit } = useEventFields();
    const timeId = `${controlProps.id}-time`;
    return (
        <div className={hostStyles.field}>
            <div className={hostStyles.fieldRow}>
                <div>
                    <label htmlFor={controlProps.id}>Start date</label>
                    <input
                        {...controlProps}
                        type="date"
                        className={hostStyles.input}
                        value={form.startDate}
                        disabled={isLocked || controlProps.disabled}
                        onChange={(event) => edit({ startDate: event.target.value })}
                    />
                </div>
                <div>
                    <label htmlFor={timeId}>Start time</label>
                    <input
                        {...controlProps}
                        id={timeId}
                        type="time"
                        className={hostStyles.input}
                        value={form.startTime}
                        disabled={isLocked || controlProps.disabled}
                        onChange={(event) => edit({ startTime: event.target.value })}
                    />
                </div>
            </div>
            <p className={hostStyles.fieldHint}>{hint}</p>
            {problem}
        </div>
    );
};
