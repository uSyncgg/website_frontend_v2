import { useId, useRef, useState } from 'react';
import type { RefObject } from 'react';
import styles from './AdminAnalytics.module.css';
import claimStyles from './ClaimsTab.module.css';

type ReasonForHostState = {
    text: string;
    isMissing: boolean;
    field: RefObject<HTMLTextAreaElement | null>;
    change: (text: string) => void;
    /** Whether there's one. If not, asks for it. */
    require: () => boolean;
};

/** The reason a review can't be sent without. */
export const useReasonForHost = (): ReasonForHostState => {
    const [text, setText] = useState('');
    const [isMissing, setIsMissing] = useState(false);
    const field = useRef<HTMLTextAreaElement>(null);
    return {
        text,
        isMissing,
        field,
        change: (changed) => {
            setText(changed);
            setIsMissing(false);
        },
        require: () => {
            if (text.trim()) return true;
            setIsMissing(true);
            field.current?.focus();
            return false;
        },
    };
};

type ReasonForHostProps = { reason: ReasonForHostState; label: string; missing: string };

/** What staff write here goes to the host, unlike an approval's note, so the label always says so. */
export const ReasonForHost = ({ reason, label, missing }: ReasonForHostProps) => {
    const problemId = useId();
    return (
        <>
            <label className={claimStyles.note}>
                {label} (the host will see it)
                <textarea
                    ref={reason.field}
                    className={styles.input}
                    rows={2}
                    maxLength={2000}
                    value={reason.text}
                    aria-invalid={reason.isMissing}
                    aria-describedby={reason.isMissing ? problemId : undefined}
                    onChange={(event) => reason.change(event.target.value)}
                />
            </label>
            {reason.isMissing && (
                <p id={problemId} className={claimStyles.problem}>
                    {missing}
                </p>
            )}
        </>
    );
};
