import type { FieldError } from 'utils/apiError';
import { keysIn } from './savedFields';
import type { UnsavedFields } from './savedFields';
import type { Step } from './steps';
import type { EventAdmin } from './useEventAdmins';

/** Something that stops the event from being published or converted, and the step to fix it on if it has one. */
export type PublishProblem = FieldError & { step: Step | undefined };

/** The form's field in a problem's: one with an event admin is on `admins.<profile id>`. */
export const formField = (problemField: string): string => problemField.split('.')[0];

/** Everything known to be wrong with the event, in the order of the steps. */
export const publishProblems = (
    steps: Step[],
    { problems, errors }: { problems: UnsavedFields; errors: FieldError[] },
    admins: EventAdmin[],
): PublishProblem[] => {
    const unsaved = keysIn(problems).flatMap((field) => {
        const problem = problems[field];
        return problem ? [{ field, message: problem.reason }] : [];
    });
    // The API only knows an older value of a field that couldn't be saved.
    const found = errors.filter(({ field }) => !(formField(field) in problems));
    const placed = [...unsaved, ...found].map((problem) => ({
        ...problem,
        message: withAdminName(problem, admins),
        step: steps.find(({ fields }) => fields.some((field) => field === formField(problem.field))),
    }));
    return [
        ...steps.flatMap((step) => placed.filter((problem) => problem.step === step)),
        ...placed.filter(({ step }) => !step),
    ];
};

/** The API doesn't say which event admin a problem is with, other than by profile id. */
const withAdminName = ({ field, message }: FieldError, admins: EventAdmin[]): string => {
    const admin = admins.find(({ public_id }) => field === `admins.${public_id}`);
    return admin ? `${admin.username}: ${message}` : message;
};
