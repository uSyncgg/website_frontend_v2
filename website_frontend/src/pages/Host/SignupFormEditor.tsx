import type { ReactNode } from 'react';
import { FaPlus, FaTrash } from 'react-icons/fa';
import type { SignupForm } from './hostedEventDefaults';
import styles from './Host.module.css';

type Question = SignupForm['questions'][number];

// Gamertag is always asked for; Discord and Twitter / X are the only other IDs.
export const PLAYER_FIELD_OPTIONS = ['Discord', 'Twitter / X'];
// The API's limits (its schemas/brackets.py).
const MAX_QUESTIONS = 20;
const MAX_QUESTION_LENGTH = 120;
const MAX_OPTIONS_LENGTH = 1000;

type SignupFormEditorProps = {
    signupForm: SignupForm;
    onChange: (signupForm: SignupForm) => void;
    /** Who fills it in, below what each player is asked for. */
    note?: ReactNode;
};

/** What everyone who enters fills in, so the host knows who joined. */
export const SignupFormEditor = ({ signupForm, onChange, note }: SignupFormEditorProps) => {
    const { playerFields, questions } = signupForm;
    const togglePlayerField = (field: string) =>
        onChange({
            ...signupForm,
            playerFields: playerFields.includes(field)
                ? playerFields.filter((other) => other !== field)
                : [...playerFields, field],
        });
    const setQuestions = (changed: Question[]) => onChange({ ...signupForm, questions: changed });
    const editQuestion = (position: number, changes: Partial<Question>) =>
        setQuestions(questions.map((question, index) => (index === position ? { ...question, ...changes } : question)));
    return (
        <>
            <p className={styles.blurb} style={{ margin: 0 }}>
                Everyone who signs up fills this in, free or paid, so you can see exactly who joined. You'll find their
                answers on the Entrants tab.
            </p>
            <div>
                <span className={styles.fieldLabel}>Ask each player for</span>
                <div className={styles.pillGrid}>
                    <span className={`${styles.pill} ${styles.pillOn} ${styles.pillLocked}`}>Gamertag (always)</span>
                    {PLAYER_FIELD_OPTIONS.map((field) => (
                        <button
                            key={field}
                            type="button"
                            aria-pressed={playerFields.includes(field)}
                            className={`${styles.pill} ${playerFields.includes(field) ? styles.pillOn : ''}`}
                            onClick={() => togglePlayerField(field)}
                        >
                            {field}
                        </button>
                    ))}
                </div>
                {note && <p className={styles.fieldHint}>{note}</p>}
            </div>

            <div>
                <span className={styles.fieldLabel}>Extra questions</span>
                {questions.map((question, position) => (
                    <div key={position} className={styles.questionRow}>
                        <input
                            className={styles.input}
                            value={question.label}
                            onChange={(event) => editQuestion(position, { label: event.target.value })}
                            placeholder="Question"
                            aria-label="Question"
                            maxLength={MAX_QUESTION_LENGTH}
                        />
                        <select
                            className={styles.select}
                            value={question.type}
                            onChange={(event) => editQuestion(position, { type: event.target.value })}
                            aria-label="Answer type"
                        >
                            <option value="text">Short answer</option>
                            <option value="select">Dropdown</option>
                        </select>
                        <label className={styles.checkRow}>
                            <input
                                type="checkbox"
                                checked={question.required}
                                onChange={(event) => editQuestion(position, { required: event.target.checked })}
                            />{' '}
                            Required
                        </label>
                        <button
                            type="button"
                            className={`${styles.iconBtn} ${styles.removeBtn}`}
                            onClick={() => setQuestions(questions.filter((_, index) => index !== position))}
                            aria-label="Remove question"
                        >
                            <FaTrash />
                        </button>
                        {question.type === 'select' && (
                            <input
                                className={`${styles.input} ${styles.questionOptions}`}
                                value={question.options}
                                onChange={(event) => editQuestion(position, { options: event.target.value })}
                                placeholder="Options, separated by commas"
                                aria-label="Dropdown options"
                                maxLength={MAX_OPTIONS_LENGTH}
                            />
                        )}
                    </div>
                ))}
                {questions.length < MAX_QUESTIONS && (
                    <button
                        type="button"
                        className={`${styles.ghostBtn} ${styles.smallBtn}`}
                        onClick={() =>
                            setQuestions([...questions, { label: '', type: 'text', options: '', required: false }])
                        }
                    >
                        <FaPlus /> Add a question
                    </button>
                )}
            </div>
        </>
    );
};
