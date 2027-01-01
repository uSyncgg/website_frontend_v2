import { useCallback, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import { convertListedEventUrl, manageEventUrl } from 'routes/routePaths';
import type { ConversionStart, ListingToEdit } from 'services/events';
import { refreshWallet } from 'services/wallet';
import { readEventFormParams } from 'utils/eventFormUrl';
import { EventFieldsContext } from '../EventForm/EventFieldsContext';
import type { EventFields } from '../EventForm/EventFieldsContext';
import type { EventForm } from '../EventForm/eventForm';
import { guaranteeToPay } from '../EventForm/eventFormMoney';
import { EventStepsContext } from '../EventForm/EventStepsContext';
import type { EventSteps } from '../EventForm/EventStepsContext';
import { focusField } from '../EventForm/fields';
import { CONVERTING } from '../EventForm/finishWords';
import { LeaveGuard } from '../EventForm/LeaveGuard';
import { formField, stepProblems } from '../EventForm/stepProblems';
import { problemsByField } from '../EventForm/refusedFields';
import { keysIn, pickFields } from '../EventForm/savedFields';
import type { SavedField } from '../EventForm/savedFields';
import { StepsFrame } from '../EventForm/StepsFrame';
import { useEventAdmins } from '../EventForm/useEventAdmins';
import { useOpenStep } from '../EventForm/useOpenStep';
import { ConversionContext } from './ConversionContext';
import { conversionFormFrom, readConversionForm } from './conversionForm';
import { CONVERSION_STEPS } from './conversionSteps';
import { useConversion } from './useConversion';

/** Whatever the form asks, the event isn't hosted yet, so all of it can change. */
const NOTHING: EventFields['locked'] = {};

type ConvertListedEventFormProps = {
    event: ListingToEdit;
    start: ConversionStart;
    /** The public id of the profile to host it with. */
    hostProfile: string;
};

/** The steps that convert a listed event. Nothing is saved until the last one. */
export const ConvertListedEventForm = ({ event, start, hostProfile }: ConvertListedEventFormProps) => {
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const [params] = useSearchParams();
    const [form, setForm] = useState(() => conversionFormFrom(start, event, hostProfile));
    const isUnsent = useRef(false);

    const reading = useMemo(() => readConversionForm(form), [form]);
    const [noticed, setNoticed] = useState<SavedField[]>([]);
    const { converting, errors, send, refuse, forgetRefusal } = useConversion(event.id, reading.values);
    const admins = useEventAdmins(form.admins);
    // Not while it's being typed, but once they move on from it.
    const typedWrong = pickFields(reading.problems, (field) => noticed.includes(field));
    const whatIsWrong = stepProblems(CONVERSION_STEPS, { problems: typedWrong, errors }, admins.players);

    const noticeProblems = () => setNoticed(keysIn(reading.problems));
    const open = useOpenStep(CONVERSION_STEPS, readEventFormParams(params).step, forgetRefusal);
    const { step } = open;

    const edit = (changes: Partial<EventForm>) => {
        isUnsent.current = true;
        setForm((before) => ({ ...before, ...changes }));
    };
    const goToNextStep = () => {
        noticeProblems();
        const refused = step.fields.find((field) => reading.problems[field]?.isRefused);
        const next = CONVERSION_STEPS[CONVERSION_STEPS.indexOf(step) + 1];
        if (refused) focusField(refused);
        else void navigate(convertListedEventUrl(event.id, { step: next.name }));
    };
    const convert = async () => {
        noticeProblems();
        if (keysIn(reading.problems).length > 0) {
            refuse();
            return;
        }
        const converted = await send();
        if (!converted) return;
        isUnsent.current = false;
        // The account menu shows it too.
        if (guaranteeToPay(form) !== null) void refreshWallet();
        // Replaced, as the listed event at this address is gone.
        if (!open.hasLeftForm()) void navigate(manageEventUrl(converted.bracketPublicId), { replace: true });
    };

    const eventSteps: EventSteps = {
        steps: CONVERSION_STEPS,
        stepUrl: (to, field) => convertListedEventUrl(event.id, { step: to, field }),
        admins,
        finishWords: CONVERTING,
        isFinishing: converting.state === 'sending',
        saveBeforeLeaving: null,
    };
    const problems = {
        ...problemsByField(whatIsWrong.map(({ field, message }) => ({ field: formField(field), message }))),
        ...typedWrong,
    };
    return (
        <ConversionContext.Provider value={{ start, feeBullets: event.feeDetails, whatIsWrong, converting, convert }}>
            <EventFieldsContext.Provider value={{ form, edit, problems, locked: NOTHING }}>
                <EventStepsContext.Provider value={eventSteps}>
                    <LeaveGuard
                        hasUnsavedEdits={useCallback(() => isUnsent.current, [])}
                        staysOnForm={(next) => next.pathname === pathname}
                    />
                    <StepsFrame open={open} whatIsWrong={whatIsWrong} onNext={goToNextStep} />
                </EventStepsContext.Provider>
            </EventFieldsContext.Provider>
        </ConversionContext.Provider>
    );
};
