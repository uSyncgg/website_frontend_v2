import type { Ruleset } from 'services/brackets';
import styles from './Host.module.css';

/** What picking a ruleset means, with a link to the picked one's rules. */
export const RulesetHint = ({ ruleset }: { ruleset: Pick<Ruleset, 'name' | 'url'> | undefined }) =>
    ruleset ? (
        <>
            Players see this ruleset on your event.{' '}
            <a href={ruleset.url} target="_blank" rel="noopener noreferrer" className={styles.externalLink}>
                Read the {ruleset.name} rules ↗
            </a>
        </>
    ) : (
        'Your event is played under an official ruleset, exactly as published.'
    );
