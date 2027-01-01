import type { FormEvent, ReactNode } from 'react';
import { Link } from 'react-router';
import hostStyles from '../Host.module.css';
import styles from './EventForm.module.css';
import { useEventFields } from './EventFieldsContext';
import { useEventSteps } from './EventStepsContext';
import type { PublishProblem } from './publishProblems';
import type { OpenStep } from './useOpenStep';

type StepsFrameProps = {
    open: OpenStep;
    /** What's in the way of finishing, to mark the steps it's on. */
    whatIsWrong: PublishProblem[];
    /** Above the open step. */
    status?: ReactNode;
    isMoving?: boolean;
    onNext: () => void;
};

/** The steps, the one that's open, and moving between them. */
export const StepsFrame = ({ open, whatIsWrong, status, isMoving = false, onNext }: StepsFrameProps) => {
    const { problems } = useEventFields();
    const { steps, stepUrl } = useEventSteps();
    const { step, heading } = open;
    const index = steps.indexOf(step);
    const refusals = step.fields.flatMap((field) => {
        const problem = problems[field];
        return problem?.isRefused ? [{ field, reason: problem.reason }] : [];
    });
    const submit = (event: FormEvent) => {
        event.preventDefault();
        if (!isMoving && index < steps.length - 1) onNext();
    };
    return (
        <>
            <nav aria-label="Steps">
                <ol className={styles.steps}>
                    {steps.map(({ name, title }, position) => {
                        const isUnfinished = whatIsWrong.some((problem) => problem.step?.name === name);
                        return (
                            <li key={name}>
                                <Link
                                    to={stepUrl(name)}
                                    className={`${styles.step} ${name === step.name ? styles.stepOpen : ''} ${isUnfinished ? styles.stepUnfinished : ''}`}
                                    aria-current={name === step.name ? 'step' : undefined}
                                >
                                    <span className={styles.stepNumber}>{position + 1}</span> {title}
                                    {isUnfinished && <span className={styles.srOnly}> (unfinished)</span>}
                                </Link>
                            </li>
                        );
                    })}
                </ol>
            </nav>
            {status}
            <form onSubmit={submit} noValidate>
                <section className={`${hostStyles.card} ${hostStyles.form}`} aria-labelledby="event-form-step">
                    <h2
                        id="event-form-step"
                        ref={heading}
                        tabIndex={-1}
                        className={`${hostStyles.sectionTitle} ${styles.stepTitle}`}
                    >
                        {step.title}
                    </h2>
                    <step.Content />
                </section>
                {refusals.length > 0 && (
                    <div className={hostStyles.fieldError} role="alert">
                        Fix this before the next step:
                        <ul className={styles.refusals}>
                            {refusals.map(({ field, reason }) => (
                                <li key={field}>{reason}</li>
                            ))}
                        </ul>
                    </div>
                )}
                <div className={hostStyles.formActions}>
                    {index > 0 && (
                        <Link to={stepUrl(steps[index - 1].name)} className={hostStyles.ghostBtn}>
                            Back
                        </Link>
                    )}
                    {index < steps.length - 1 && (
                        <button type="submit" className={hostStyles.primaryBtn} disabled={isMoving}>
                            {isMoving ? 'Saving…' : 'Next'}
                        </button>
                    )}
                </div>
            </form>
        </>
    );
};
