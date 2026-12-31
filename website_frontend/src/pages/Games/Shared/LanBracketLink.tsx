import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { bracketUrl } from 'routes/routePaths';
import { getLanBracket, type LanBracket } from 'services/lanBracket';
import styles from './LanBracketLink.module.css';

export const BracketLink = ({ bracketId }: { bracketId: string }) => (
    <div className={styles.container}>
        <Link to={bracketUrl(bracketId)} className={styles.link}>
            View bracket
        </Link>
    </div>
);

// "View bracket" on a listed LAN's page, once uSync staff have published its bracket. Until then the page
// has no link; if the lookup fails it says so, as there may be a bracket the visitor can't reach from here.
export const LanBracketLink = ({ path }: { path: string }) => {
    const [bracket, setBracket] = useState<LanBracket | null>(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        let current = true;
        setBracket(null);
        setFailed(false);
        getLanBracket(path)
            .then((found) => {
                if (current) setBracket(found);
            })
            .catch(() => {
                if (current) setFailed(true);
            });
        return () => {
            current = false;
        };
    }, [path]);

    if (failed) {
        return (
            <div className={styles.container}>
                <p role="alert" className={styles.error}>
                    Couldn't check for this LAN's bracket.
                </p>
            </div>
        );
    }
    if (!bracket) return null;
    return <BracketLink bracketId={bracket.public_id} />;
};
