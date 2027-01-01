import hostStyles from '../Host.module.css';
import { TeamSizeField } from '../EventForm/basicsFields';
import { SignupFormField, SignupFormSummary } from '../EventForm/DetailsStep';
import { EntryFeeStep } from '../EventForm/EntryFeeStep';
import { useEventFields } from '../EventForm/EventFieldsContext';
import { FormatStep, FormatSummary } from '../EventForm/FormatStep';
import { ADMINS, DETAILS, ENTRY_FEE, FORMAT, REVIEW } from '../EventForm/steps';
import type { Step } from '../EventForm/steps';
import { SummaryRow } from '../EventForm/SummaryRow';
import { useOpenConversion } from './ConversionContext';
import { advertisedPrize } from './conversionForm';
import { ConversionReview } from './ConversionReview';
import { ListedFeeBullets } from './ListedFeeBullets';

const ConversionFormat = () => (
    <>
        <TeamSizeField />
        <FormatStep />
    </>
);

const ConversionFormatSummary = () => {
    const { form } = useEventFields();
    return (
        <>
            <SummaryRow label="Team size">{form.teamSize}</SummaryRow>
            <FormatSummary />
        </>
    );
};

const ConversionEntryFee = () => {
    const { start, feeBullets } = useOpenConversion();
    const promised = advertisedPrize(start, feeBullets);
    return (
        <>
            <ListedFeeBullets intro="Your listing says this. It isn't carried over, so set it again here:" />
            {promised && (
                <p className={hostStyles.muted}>
                    {`Your listing says ${promised}. It isn't carried over, so set the prize again here.`}
                </p>
            )}
            <EntryFeeStep />
        </>
    );
};

/** A hosted event's, without what the listing already settles. Team size is in Basics when posting. */
export const CONVERSION_STEPS: Step[] = [
    {
        ...FORMAT,
        fields: ['teamSize', ...FORMAT.fields],
        Content: ConversionFormat,
        Summary: ConversionFormatSummary,
    },
    { ...DETAILS, fields: ['signupForm'], Content: SignupFormField, Summary: SignupFormSummary },
    ADMINS,
    { ...ENTRY_FEE, Content: ConversionEntryFee },
    { ...REVIEW, Content: ConversionReview },
];
