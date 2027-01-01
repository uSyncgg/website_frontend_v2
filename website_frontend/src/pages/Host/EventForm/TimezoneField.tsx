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
export const TimezoneField = ({ value, onChange, others = [] }: TimezoneFieldProps) => (
    <SelectField
        field="timezone"
        label="Timezone"
        value={value}
        onChange={onChange}
        placeholder="Choose a timezone"
        options={[...US_TIMEZONES, ...others].map((timezone) => ({ value: timezone, label: timezoneLabel(timezone) }))}
        labelOf={timezoneLabel}
    />
);
