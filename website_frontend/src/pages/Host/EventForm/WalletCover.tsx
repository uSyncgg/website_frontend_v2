import { useEffect } from 'react';
import type { MouseEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { walletUrl } from 'routes/routePaths';
import { refreshWallet, useWallet } from 'services/wallet';
import { formatMoney } from 'utils/moneyFormat';
import hostStyles from '../Host.module.css';
import { useEventFields } from './EventFieldsContext';
import { useEventSteps } from './EventStepsContext';
import { guaranteeToPay } from './eventFormMoney';

/** What finishing takes from the host's wallet. Nothing without a guaranteed prize. */
export const GuaranteeNotice = () => {
    const { form } = useEventFields();
    const { finishWords } = useEventSteps();
    const guarantee = guaranteeToPay(form);
    if (guarantee === null) return null;
    return (
        <div>
            <p className={hostStyles.preWrap}>
                {`${finishWords.doing} takes ${formatMoney(guarantee)} from your uSync wallet for your guaranteed prize. It's held for the event, and comes back if you cancel.`}
            </p>
            <WalletCover />
        </div>
    );
};

/** What's in the host's wallet, and whether it can pay the guaranteed prize on the last step. */
export const WalletCover = () => {
    const { form } = useEventFields();
    const { finishWords, isFinishing } = useEventSteps();
    // Loaded again when the last step is refused, as a wallet that changed meanwhile may be why.
    const { wallet, error } = useWallet(!isFinishing);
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
                    That's {formatMoney(short)} short of your guaranteed prize. <AddFunds /> before you{' '}
                    {finishWords.verb}.
                </strong>
            )}
        </div>
    );
};

const AddFunds = () => {
    const { saveBeforeLeaving } = useEventSteps();
    return saveBeforeLeaving ? <SaveAndAddFunds save={saveBeforeLeaving} /> : <AddFundsInNewTab />;
};

const SaveAndAddFunds = ({ save }: { save: () => Promise<void> }) => {
    const navigate = useNavigate();
    // Saved first, so the host comes back to everything they typed.
    const saveAndGo = async (event: MouseEvent) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();
        await save();
        void navigate(walletUrl());
    };
    return (
        <Link to={walletUrl()} className={hostStyles.externalLink} onClick={(event) => void saveAndGo(event)}>
            Add funds
        </Link>
    );
};

const AddFundsInNewTab = () => {
    // The other tab can't tell this one that the wallet changed.
    useEffect(() => {
        const loadAgain = () => void refreshWallet();
        window.addEventListener('focus', loadAgain);
        return () => window.removeEventListener('focus', loadAgain);
    }, []);
    return (
        <Link to={walletUrl()} className={hostStyles.externalLink} target="_blank" rel="noopener">
            Add funds in a new tab
        </Link>
    );
};
