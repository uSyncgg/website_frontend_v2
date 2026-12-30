import { FaPlus, FaTrash } from 'react-icons/fa';
import styles from './Host.module.css';

const MAX_RESTRICTIONS = 10;

type RestrictionsEditorProps = { restrictions: string[]; onChange: (restrictions: string[]) => void };

/** The restrictions a host makes up, such as "No snipers". A new one starts empty. */
export const RestrictionsEditor = ({ restrictions, onChange }: RestrictionsEditorProps) => (
    <>
        {restrictions.map((restriction, position) => (
            <div key={position} className={styles.restrictionRow}>
                <input
                    className={styles.input}
                    value={restriction}
                    maxLength={200}
                    aria-label={`Restriction ${position + 1}`}
                    onChange={(event) =>
                        onChange(restrictions.map((other, index) => (index === position ? event.target.value : other)))
                    }
                    placeholder="e.g. No snipers, controller only, NA servers"
                />
                <button
                    type="button"
                    className={`${styles.iconBtn} ${styles.removeBtn}`}
                    aria-label="Remove restriction"
                    onClick={() => onChange(restrictions.filter((_, index) => index !== position))}
                >
                    <FaTrash />
                </button>
            </div>
        ))}
        {restrictions.length < MAX_RESTRICTIONS && (
            <button
                type="button"
                className={`${styles.ghostBtn} ${styles.smallBtn}`}
                onClick={() => onChange([...restrictions, ''])}
            >
                <FaPlus /> Add a restriction
            </button>
        )}
    </>
);
