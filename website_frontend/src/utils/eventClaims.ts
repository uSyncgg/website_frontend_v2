import type { ApiSchema } from 'types/api';

// How the claim page and uSync staff's Claims tab name what a claimant picked, in the order the page offers it.

type Claim = ApiSchema<'EventClaimToReviewOut'>;

export const CLAIM_ROLE_LABELS: Record<Claim['role'], string> = {
    owner: 'Owner / founder',
    organizer: 'Tournament organizer',
    staff: 'Staff / admin',
    other: 'Other',
};

export const CONTACT_METHOD_LABELS: Record<Claim['contactMethod'], string> = {
    email: 'Email',
    discord: 'Discord',
    twitter: 'X / Twitter',
};
