import type { ReactNode } from 'react';
import { LoadingWheel } from 'components';
import { useLanInfo } from 'hooks';
import { lanUrl } from 'routes/routePaths';
import type { ApiSchema } from 'types/api';
import { getLoadErrorMessage } from 'utils/apiError';
import { CheckoutLink } from '../CheckoutLink';

const NOT_ON_SALE_NOW = "Passes aren't on sale right now.";
const STARTED = "This event has started, so passes aren't on sale.";
const OVER = "This event is over, so passes aren't on sale.";
const CANCELLED = "This event was cancelled, so passes aren't on sale.";

const REASONS: Record<ApiSchema<'LanInformationOut'>['stage'], string> = {
    upcoming: NOT_ON_SALE_NOW,
    registration: NOT_ON_SALE_NOW,
    seeding: NOT_ON_SALE_NOW,
    underway: STARTED,
    live: STARTED,
    complete: OVER,
    paid_out: OVER,
    cancelled: CANCELLED,
};

const Message = ({ children }: { children: ReactNode }) => (
    <p style={{ textAlign: 'center', color: 'white', fontSize: '1.5rem', padding: '2rem 0' }}>{children}</p>
);

export const PassesLoadError = ({ error }: { error: unknown }) => (
    <Message>{getLoadErrorMessage(error, 'Unable to load passes for this event right now.')}</Message>
);

/** Why a LAN has no passes on sale. Asks for its stage itself, because the passes response is only a list. */
export const NothingOnSale = ({ eventPath }: { eventPath: string }) => {
    const { data: lan, loading, error } = useLanInfo(eventPath);

    if (loading) return <LoadingWheel />;
    if (error || !lan) return <PassesLoadError error={error} />;
    return (
        <div style={{ textAlign: 'center' }}>
            <Message>{REASONS[lan.stage]}</Message>
            <CheckoutLink to={lanUrl(eventPath)}>Back to event</CheckoutLink>
        </div>
    );
};
