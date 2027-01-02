type LosesBadgeProps = { name: string; losesHeaderImage: boolean };

/** The rest of a sentence that starts with "This", on what approving an unverified host's claim costs the listing. */
export const LosesBadge = ({ name, losesHeaderImage }: LosesBadgeProps) => (
    <>
        host isn't verified, so {name} will lose its Verified badge{losesHeaderImage && ' and its own Header Image'}.
    </>
);
