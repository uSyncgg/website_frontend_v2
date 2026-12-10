import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { getLanBracket, type LanBracket } from 'services/lanBracket';
import styles from './LanBracketLink.module.css';

// "View bracket" on a listed LAN's page, once uSync staff have published its bracket. Until then, or if the
// lookup fails, the page simply has no link: the rest of the page doesn't depend on it.
export const LanBracketLink = ({ path }: { path: string }) => {
    const [bracket, setBracket] = useState<LanBracket | null>(null);

    useEffect(() => {
        let current = true;
        setBracket(null);
        getLanBracket(path)
            .then((found) => {
                if (current) setBracket(found);
            })
            .catch(() => {
                if (current) setBracket(null);
            });
        return () => {
            current = false;
        };
    }, [path]);

    if (!bracket) return null;
    return (
        <div className={styles.container}>
            <Link to={`/brackets/${encodeURIComponent(bracket.public_id)}`} className={styles.link}>
                View bracket
            </Link>
        </div>
    );
};
