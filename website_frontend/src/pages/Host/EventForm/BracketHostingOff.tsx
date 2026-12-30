import { Link } from 'react-router';
import { settingsUrl } from 'routes/routePaths';
import hostStyles from '../Host.module.css';

export const BracketHostingOff = () => (
    <>
        Bracket hosting is off for your host profile.{' '}
        <Link to={settingsUrl('host')} className={hostStyles.externalLink}>
            Turn on bracket hosting
        </Link>{' '}
        to host on uSync.
    </>
);
