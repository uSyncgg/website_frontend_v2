import { Link } from 'react-router';
import styles from './EventForm.module.css';
import { useEventSteps } from './EventStepsContext';
import { formField } from './publishProblems';
import type { PublishProblem } from './publishProblems';

type ProblemListProps = {
    problems: PublishProblem[];
    /** Why it can't be finished whatever the fields say. */
    refusals?: string[];
};

/** What to fix before finishing, each linked to its field if it's about one. */
export const ProblemList = ({ problems, refusals = [] }: ProblemListProps) => {
    const { stepUrl, finishWords } = useEventSteps();
    return (
        <>
            <h3 className={styles.reviewTitle}>Fix these before you {finishWords.verb}</h3>
            <ul className={styles.refusals}>
                {refusals.map((refusal) => (
                    <li key={refusal}>{refusal}</li>
                ))}
                {problems.map(({ field, message, step }) => (
                    <li key={`${field} ${message}`}>
                        {step ? <Link to={stepUrl(step.name, formField(field))}>{message}</Link> : message}
                    </li>
                ))}
            </ul>
        </>
    );
};
