import type { MouseEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { walletUrl } from 'routes/routePaths';
import { useWallet } from 'services/wallet';
import { formatMoney } from 'utils/moneyFormat';
import hostStyles from '../Host.module.css';
import { useEventForm } from './EventFormContext';
import { guaranteeToPay } from './eventFormMoney';

/** What's in the host's wallet, and whether it can pay the guaranteed prize when the event is published. */
export const WalletCover = () => {
    const { form, publishing } = useEventForm();
    // Loaded again when publishing is refused, as a wallet that changed meanwhile may be why.
    const { wallet, error } = useWallet(publishing.state !== 'publishing');
    const guarantee = guaranteeToPay(form);
    const short = wallet && guarantee !== null ? guarantee - wallet.totalCents : 0;
    return (
        <div className={hostStyles.fieldHint} aria-live="polite">
            {wallet && `Your wallet: ${formatMoney(wallet.totalCents)}.`}
            {!wallet && error && "We couldn't load your wallet, so we can't tell if it covers the prize."}
            {wallet?.frozen && (
                <strong>
                    {' '}
                    It's frozen after a disputed deposit, so it can't pay a guaranteed prize. Contact uSync support.
                </strong>
            )}
            {wallet && !wallet.frozen && short > 0 && (
                <strong>
                    {' '}
                    That's {formatMoney(short)} short of your guaranteed prize. <AddFunds /> before you publish.
                </strong>
            )}
        </div>
    );
};

const AddFunds = () => {
    const { withDraft } = useEventForm();
    const navigate = useNavigate();
    // Saved first, so the host comes back to everything they typed.
    const saveAndGo = async (event: MouseEvent) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();
        // If it can't be saved, leaving asks about it.
        await withDraft(() => Promise.resolve()).catch(() => undefined);
        void navigate(walletUrl());
    };
    return (
        <Link to={walletUrl()} className={hostStyles.externalLink} onClick={(event) => void saveAndGo(event)}>
            Add funds
        </Link>
    );
};
