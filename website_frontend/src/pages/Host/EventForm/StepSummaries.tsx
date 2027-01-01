import { Link } from 'react-router';
import hostStyles from '../Host.module.css';
import styles from './EventForm.module.css';
import { useEventSteps } from './EventStepsContext';

/** Everything the host entered, by step, with a way back to each. */
export const StepSummaries = () => {
    const { steps, stepUrl } = useEventSteps();
    return steps.map(
        ({ name, title, Summary }) =>
            Summary && (
                <section key={name} aria-labelledby={`review-${name}`}>
                    <div className={styles.summaryHeader}>
                        <h3 id={`review-${name}`} className={styles.reviewTitle}>
                            {title}
                        </h3>
                        <Link to={stepUrl(name)} className={hostStyles.externalLink}>
                            Edit <span className={styles.srOnly}>{title}</span>
                        </Link>
                    </div>
                    <dl className={`${hostStyles.detailList} ${styles.summary}`}>
                        <Summary />
                    </dl>
                </section>
            ),
    );
};
