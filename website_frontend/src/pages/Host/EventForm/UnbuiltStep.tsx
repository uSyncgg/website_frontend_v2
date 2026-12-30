import styles from '../Host.module.css';

/** Holds the place of a step that a later ticket of #174 builds. Nothing links to the form until they all are. */
export const UnbuiltStep = () => <p className={styles.muted}>This step isn't ready yet.</p>;
