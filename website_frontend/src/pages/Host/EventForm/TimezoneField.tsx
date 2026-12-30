import { US_TIMEZONES } from 'data/unitedStates';
import { timezoneLabel } from 'utils/zonedTime';
import { SelectField } from './fields';

type TimezoneFieldProps = {
    value: string;
    onChange: (timezone: string) => void;
    /** Offered along with the timezones of the United States. */
    others?: string[];
};

/** The timezone a start is in, for when neither an address nor the browser can say. */
export const TimezoneField = ({ value, onChange, others = [] }: TimezoneFieldProps) => {
    const offered = [...US_TIMEZONES, ...others];
    // One from a match picked earlier, or the browser's, can be missing.
    const timezones = value && !offered.includes(value) ? [value, ...offered] : offered;
    return (
        <SelectField
            field="timezone"
            label="Timezone"
            value={value}
            onChange={onChange}
            placeholder="Choose a timezone"
            options={timezones.map((timezone) => ({ value: timezone, label: timezoneLabel(timezone) }))}
        />
    );
};
