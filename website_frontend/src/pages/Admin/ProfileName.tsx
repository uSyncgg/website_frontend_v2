import { Link } from 'react-router';
import { profileUrl } from 'routes/routePaths';

type Props = { username: string | null; publicId: string | null };

// Opens in a new tab so the dashboard keeps its filters and scroll position.
export const ProfileName = ({ username, publicId }: Props) =>
    username && publicId ? (
        <Link to={profileUrl({ public_id: publicId, username })} target="_blank">
            {username}
        </Link>
    ) : (
        <>{username || '—'}</>
    );
