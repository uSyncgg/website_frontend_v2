import type { SyntheticEvent } from 'react';
import { Link } from 'react-router';
import { profileUrl } from 'utils/profiles';

type Props = { username: string | null; publicId: string | null };

// Wallets rows load the wallet on click or Enter, and their Enter handler would cancel the link.
const keepToLink = (e: SyntheticEvent) => e.stopPropagation();

// Opens in a new tab so the dashboard keeps its filters and scroll position.
export const ProfileName = ({ username, publicId }: Props) =>
    username && publicId ? (
        <Link
            to={profileUrl({ public_id: publicId, username })}
            target="_blank"
            onClick={keepToLink}
            onKeyDown={keepToLink}
        >
            {username}
        </Link>
    ) : (
        <>{username || '—'}</>
    );
