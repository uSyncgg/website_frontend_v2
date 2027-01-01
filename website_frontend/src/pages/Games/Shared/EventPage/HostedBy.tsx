import { Link } from 'react-router';
import { profileUrl } from 'routes/routePaths';
import type { ApiSchema } from 'types/api';
import styles from './HostedBy.module.css';

/** The host's profile on the page of an event, listed platform or League Parent. Nothing if it shows no host. */
export const HostedBy = ({ host }: { host?: ApiSchema<'LanInformationOut'>['host'] }) =>
    host && (
        <p className={styles.host}>
            Hosted by <Link to={profileUrl(host)}>{host.username}</Link>
        </p>
    );
