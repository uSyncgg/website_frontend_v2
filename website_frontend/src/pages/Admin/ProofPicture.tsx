import { useState } from 'react';
import { getClaimProofUrl } from 'services/claimReview';
import { getApiErrorMessage } from 'utils/apiError';
import styles from './AdminAnalytics.module.css';
import claimStyles from './ClaimsTab.module.css';

// It can show personal details, so it's only fetched when asked for, through a link that soon expires.
export const ProofPicture = ({ claimId, claimant }: { claimId: string; claimant: string }) => {
    const [url, setUrl] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const open = async () => {
        setIsLoading(true);
        setError('');
        try {
            setUrl(await getClaimProofUrl(claimId));
        } catch (failure) {
            setError(getApiErrorMessage(failure));
        }
        setIsLoading(false);
    };

    if (url) {
        return (
            <img
                src={url}
                alt={`Proof from ${claimant}`}
                className={claimStyles.proof}
                onError={() => {
                    setUrl(null);
                    setError('The proof picture could not be shown. Open it again.');
                }}
            />
        );
    }
    return (
        <>
            <button
                type="button"
                className={styles.ghostButton}
                disabled={isLoading}
                aria-label={`Show ${claimant}'s proof picture`}
                onClick={() => void open()}
            >
                {isLoading ? 'Opening…' : 'Show proof picture'}
            </button>
            {error && (
                <p role="alert" className={claimStyles.problem}>
                    {error}
                </p>
            )}
        </>
    );
};
